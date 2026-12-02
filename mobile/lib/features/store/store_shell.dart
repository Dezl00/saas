import 'package:flutter/material.dart';
import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/flat_widgets.dart';
import '../auth/auth_provider.dart';
import 'management_hub.dart';

class StoreShell extends ConsumerStatefulWidget {
  const StoreShell({super.key});

  @override
  ConsumerState<StoreShell> createState() => _StoreShellState();
}

class _StoreShellState extends ConsumerState<StoreShell> {
  late final String _scope;
  StreamSubscription<List<ConnectivityResult>>? _connection;
  bool _syncing = false;
  int _tab = 0;
  bool _offline = false;
  Map<String, dynamic>? _dashboard;
  List<dynamic> _orders = [];
  List<dynamic> _items = [];
  String _orderStatus = 'ALL';

  @override
  void initState() {
    super.initState();
    final auth = ref.read(authProvider);
    _scope = [auth.bootstrap?['user']?['id'], auth.storeId].join(':');
    _loadLocalFirst().then((_) {
      if (!mounted) return;
      _connection = Connectivity().onConnectivityChanged.listen((networks) {
        if (networks.contains(ConnectivityResult.none)) {
          setState(() => _offline = true);
        } else if (_offline) {
          _syncInBackground();
        }
      });
    });
  }

  @override
  void dispose() {
    _connection?.cancel();
    super.dispose();
  }

  Future<void> _loadLocalFirst() async {
    final sync = ref.read(syncEngineProvider);
    final cachedDash =
        await sync.readCache<Map<String, dynamic>>('$_scope/dashboard');
    final cachedSync =
        await sync.readCache<Map<String, dynamic>>('$_scope/lists');
    if (mounted) {
      setState(() {
        _dashboard = _allowed('dashboard', 'view') ? cachedDash : null;
        _orders = _allowed('orders', 'view')
            ? (cachedSync?['orders'] as List?) ?? []
            : [];
        _items = _allowed('catalog', 'view')
            ? (cachedSync?['menuItems'] as List?) ?? []
            : [];
      });
    }
    if (mounted) await _syncInBackground();
  }

  Future<void> _syncInBackground() async {
    if (_syncing) return;
    _syncing = true;
    final sync = ref.read(syncEngineProvider);
    final api = ref.read(apiClientProvider);
    try {
      final online = await sync.isOnline();
      if (!mounted) return;
      setState(() => _offline = !online);
      if (!online) return;
      final rejected = await sync.flushQueue(_scope);
      if (!mounted) return;
      if (rejected > 0) _notice('رفض الخادم بعض التعديلات المحفوظة');
      if (_allowed('dashboard', 'view')) {
        try {
          final res = await api.dio.get('/store/dashboard');
          final data = Map<String, dynamic>.from(res.data['data']);
          await sync.writeCache('$_scope/dashboard', data);
          if (mounted) setState(() => _dashboard = data);
        } on DioException {
          if (mounted) _notice('تعذر تحديث الإحصائيات');
        }
      }
      if (!mounted) return;
      final orders = _allowed('orders', 'view')
          ? await api.pages('/store/orders', 'orders', query: {'limit': 50})
          : <dynamic>[];
      if (!mounted) return;
      final items = _allowed('catalog', 'view')
          ? (await api.dio.get('/store/items')).data['data']['items'] as List
          : <dynamic>[];
      await sync
          .writeCache('$_scope/lists', {'orders': orders, 'menuItems': items});
      if (mounted)
        setState(() {
          _orders = orders;
          _items = items;
        });
    } on DioException {
      if (mounted) _notice('تعذر تحديث بيانات المتجر');
    } finally {
      _syncing = false;
    }
  }

  bool _allowed(String module, String action) {
    final auth = ref.read(authProvider);
    return auth.role != 'STAFF' ||
        auth.bootstrap?['user']?['permissions']?[module]?[action] == true;
  }

  void _notice(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  Future<bool> _save(String path, Map<String, dynamic> body) async {
    try {
      final sent = await ref.read(syncEngineProvider).mutateOrQueue(
            scope: _scope,
            method: 'PATCH',
            path: path,
            body: body,
          );
      if (!sent && mounted) _notice('حُفظ التعديل للإرسال عند الاتصال');
      return mounted;
    } on DioException {
      if (mounted) _notice('رفض الخادم التعديل');
      return false;
    }
  }

  Future<void> _updateOrderStatusOptimistic(
      String orderId, String newStatus) async {
    if (!await _save('/store/orders/$orderId', {'status': newStatus})) return;
    setState(() {
      _orders = _orders.map((o) {
        if (o['id'] == orderId) return {...o, 'status': newStatus};
        return o;
      }).toList();
    });
    await ref
        .read(syncEngineProvider)
        .writeCache('$_scope/lists', {'orders': _orders, 'menuItems': _items});
  }

  Future<void> _toggleItemOptimistic(String itemId, bool current) async {
    if (!await _save('/store/items', {'id': itemId, 'isAvailable': !current}))
      return;
    setState(() {
      _items = _items.map((i) {
        if (i['id'] == itemId) return {...i, 'isAvailable': !current};
        return i;
      }).toList();
    });
    await ref
        .read(syncEngineProvider)
        .writeCache('$_scope/lists', {'orders': _orders, 'menuItems': _items});
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final store = auth.bootstrap?['store'] as Map<String, dynamic>?;
    final isImpersonating = auth.impersonatingStoreId != null;
    final visibleTabs = <int>[
      if (_allowed('dashboard', 'view')) 0,
      if (_allowed('orders', 'view')) 1,
      if (_allowed('catalog', 'view')) 2,
      3,
    ];
    final activeTab = visibleTabs.contains(_tab) ? _tab : visibleTabs.first;

    return Scaffold(
      appBar: AppBar(
        title: Text(store?['name'] ?? 'لوحة المتجر'),
        actions: [
          if (_offline)
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: AppPalette.warning50,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text(
                'بدون إنترنت',
                style: TextStyle(
                    color: AppPalette.warning600,
                    fontSize: 11,
                    fontWeight: FontWeight.w600),
              ),
            ),
          if (isImpersonating)
            IconButton(
              icon: const Icon(Icons.arrow_forward_rounded),
              tooltip: 'العودة للأدمن',
              onPressed: () =>
                  ref.read(authProvider.notifier).impersonateStore(null),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _syncInBackground,
        child: IndexedStack(
          index: activeTab,
          children: [
            _buildHomeTab(),
            _buildOrdersTab(),
            _buildCatalogTab(),
            const StoreManagementHub(),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: visibleTabs.indexOf(activeTab),
        onDestinationSelected: (i) => setState(() => _tab = visibleTabs[i]),
        destinations: [
          for (final tab in visibleTabs)
            NavigationDestination(
              icon: Icon(switch (tab) {
                0 => Icons.home_outlined,
                1 => Icons.shopping_bag_outlined,
                2 => Icons.restaurant_menu_outlined,
                _ => Icons.tune_outlined,
              }),
              selectedIcon: Icon(switch (tab) {
                0 => Icons.home_rounded,
                1 => Icons.shopping_bag_rounded,
                2 => Icons.restaurant_menu_rounded,
                _ => Icons.tune_rounded,
              }),
              label: switch (tab) {
                0 => 'الرئيسية',
                1 => 'الطلبات',
                2 => 'المنتجات',
                _ => 'الإدارة',
              },
            ),
        ],
      ),
    );
  }

  Widget _buildHomeTab() {
    final stats = _dashboard?['stats'] as Map<String, dynamic>?;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          childAspectRatio: 1.45,
          children: [
            _statCard('إجمالي الطلبات', '${stats?['ordersCount'] ?? 0}',
                Icons.shopping_bag_outlined),
            _statCard('المبيعات', '${stats?['totalRevenue'] ?? 0}',
                Icons.attach_money_rounded),
            _statCard('الأقسام', '${stats?['categoriesCount'] ?? 0}',
                Icons.folder_outlined),
            _statCard('الأصناف', '${stats?['menuItemsCount'] ?? 0}',
                Icons.restaurant_menu_outlined),
          ],
        ),
        const SizedBox(height: 18),
        const Text('أحدث الطلبات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        for (final order in (_dashboard?['recentOrders'] as List? ?? const []))
          Card(
            child: ListTile(
              title: Text('#${order['orderNumber']} • ${order['customerName'] ?? ''}'),
              subtitle: Text('${order['total'] ?? 0} • ${order['status'] ?? ''}'),
              trailing: const Icon(Icons.chevron_left),
              onTap: () => _showOrderDetails(order),
            ),
          ),
      ],
    );
  }

  Widget _statCard(String title, String value, IconData icon) {
    return FlatCard(
      padding: const EdgeInsets.all(14),
      color: AppPalette.surface50,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Icon(icon, size: 20, color: Theme.of(context).primaryColor),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(value,
                  style: const TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w600)),
              Text(title,
                  style: const TextStyle(
                      fontSize: 12, color: AppPalette.surface500)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildOrdersTab() {
    final orders = _orderStatus == 'ALL'
        ? _orders
        : _orders.where((o) => o['status'] == _orderStatus).toList();
    return Column(children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
        child: DropdownButtonFormField<String>(
          value: _orderStatus,
          decoration: const InputDecoration(labelText: 'تصفية حسب الحالة'),
          items: const [
            DropdownMenuItem(value: 'ALL', child: Text('كل الطلبات')),
            DropdownMenuItem(value: 'PENDING', child: Text('جديد')),
            DropdownMenuItem(value: 'CONFIRMED', child: Text('مؤكد')),
            DropdownMenuItem(value: 'PREPARING', child: Text('قيد التحضير')),
            DropdownMenuItem(value: 'READY', child: Text('جاهز')),
            DropdownMenuItem(value: 'DELIVERED', child: Text('تم التوصيل')),
            DropdownMenuItem(value: 'CANCELLED', child: Text('ملغي')),
          ],
          onChanged: (value) => setState(() => _orderStatus = value ?? 'ALL'),
        ),
      ),
      Expanded(
        child: orders.isEmpty
            ? const Center(child: Text('لا توجد طلبات بهذه الحالة'))
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: orders.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (_, idx) {
                  final order = orders[idx];
                  return FlatCard(
                    child: Row(children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('#${order['orderNumber']} - ${order['customerName']}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
                            const SizedBox(height: 4),
                            Text('${order['total']} • ${_orderStatusLabel(order['status'] ?? '')}', style: const TextStyle(color: AppPalette.surface500, fontSize: 13)),
                          ],
                        ),
                      ),
                      if (order['status'] == 'PENDING')
                        FlatPressButton(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          radius: 12,
                          onTap: !_allowed('orders', 'update') ? null : () => _updateOrderStatusOptimistic(order['id'], 'CONFIRMED'),
                          child: const Text('تأكيد', style: TextStyle(color: Colors.white, fontSize: 12)),
                        ),
                    ]),
                    onTap: () => _showOrderDetails(order),
                  );
                },
              ),
      ),
    ]);
  }

  Widget _buildCatalogTab() {
    if (_items.isEmpty) {
      return const Center(child: Text('لا توجد أصناف مسجلة محلياً'));
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _items.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, idx) {
        final item = _items[idx];
        final available = item['isAvailable'] == true;
        return FlatCard(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(item['name'] ?? '',
                        style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text('${item['price']}',
                        style: const TextStyle(
                            color: AppPalette.surface500, fontSize: 13)),
                  ],
                ),
              ),
              Switch(
                value: available,
                onChanged: !_allowed('catalog', 'update')
                    ? null
                    : (_) => _toggleItemOptimistic(item['id'], available),
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _showOrderDetails(Map<String, dynamic> summary) async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/store/orders/${summary['id']}');
      final order = Map<String, dynamic>.from(response.data['data']);
      if (!mounted) return;
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        builder: (context) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: SingleChildScrollView(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text('طلب #${order['orderNumber']}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                Text('العميل: ${order['customerName'] ?? '-'}'),
                Text('الهاتف: ${order['customerPhone'] ?? '-'}'),
                Text('العنوان: ${order['customerAddress'] ?? '-'}'),
                Text('الحالة: ${order['status'] ?? '-'} • الدفع: ${order['paymentStatus'] ?? '-'}'),
                if ((order['notes'] ?? '').toString().isNotEmpty) Text('ملاحظات: ${order['notes']}'),
                const Divider(height: 24),
                for (final item in (order['items'] as List? ?? const []))
                  ListTile(contentPadding: EdgeInsets.zero, title: Text('${item['quantity']} × ${item['name']}'), subtitle: Text('${item['price']}')),
                Text('الإجمالي: ${order['total'] ?? summary['total']} • التوصيل: ${order['deliveryFee'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                if (_allowed('orders', 'update')) Wrap(spacing: 8, children: [
                  for (final status in const ['CONFIRMED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'])
                    if (status != order['status']) OutlinedButton(onPressed: () async { Navigator.pop(context); await _updateOrderStatusOptimistic(order['id'], status); }, child: Text(_orderStatusLabel(status))),
                ]),
                if (_allowed('orders', 'update')) ...[
                  const SizedBox(height: 12),
                  const Text('حالة الدفع', style: TextStyle(fontWeight: FontWeight.bold)),
                  Wrap(spacing: 8, children: [
                    for (final status in const ['CONFIRMED', 'FAILED'])
                      OutlinedButton(
                        onPressed: status == order['paymentStatus'] ? null : () async {
                          Navigator.pop(context);
                          await _updateOrderPaymentStatus(order['id'], status);
                        },
                        child: Text(status == 'CONFIRMED' ? 'تأكيد الدفع' : 'تعذّر الدفع'),
                      ),
                  ]),
                ],
              ]),
            ),
          ),
        ),
      );
    } on DioException {
      if (mounted) _notice('تعذر تحميل تفاصيل الطلب');
    }
  }

  String _orderStatusLabel(String status) => switch (status) {
        'CONFIRMED' => 'تأكيد',
        'PREPARING' => 'قيد التحضير',
        'READY' => 'جاهز',
        'DELIVERED' => 'تم التوصيل',
        'CANCELLED' => 'إلغاء',
        _ => status,
      };

  Future<void> _updateOrderPaymentStatus(String orderId, String paymentStatus) async {
    try {
      await ref.read(apiClientProvider).dio.patch('/store/orders/$orderId', data: {'paymentStatus': paymentStatus});
      await _syncInBackground();
    } on DioException {
      if (mounted) _notice('تعذر تحديث حالة الدفع');
    }
  }
}
