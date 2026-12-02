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
          index: _tab,
          children: [
            _buildHomeTab(),
            _buildOrdersTab(),
            _buildCatalogTab(),
            _buildSettingsTab(),
            const ManagementHub(),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: AppPalette.surface200)),
        ),
        child: BottomNavigationBar(
          currentIndex: _tab,
          onTap: (i) => setState(() => _tab = i),
          items: const [
            BottomNavigationBarItem(
                icon: Icon(Icons.home_outlined), label: 'الرئيسية'),
            BottomNavigationBarItem(
                icon: Icon(Icons.shopping_bag_outlined), label: 'الطلبات'),
            BottomNavigationBarItem(
                icon: Icon(Icons.restaurant_menu_outlined), label: 'المنتجات'),
            BottomNavigationBarItem(
                icon: Icon(Icons.settings_outlined), label: 'المزيد'),
            BottomNavigationBarItem(
                icon: Icon(Icons.grid_view_outlined), label: 'الإدارة'),
          ],
        ),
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
    if (_orders.isEmpty) {
      return const Center(child: Text('لا توجد طلبات مسجلة محلياً'));
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _orders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, idx) {
        final order = _orders[idx];
        return FlatCard(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '#${order['orderNumber']} - ${order['customerName']}',
                      style: const TextStyle(
                          fontWeight: FontWeight.w600, fontSize: 15),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${order['total']} • ${order['status']}',
                      style: const TextStyle(
                          color: AppPalette.surface500, fontSize: 13),
                    ),
                  ],
                ),
              ),
              FlatPressButton(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                radius: 12,
                onTap: !_allowed('orders', 'update')
                    ? null
                    : () =>
                        _updateOrderStatusOptimistic(order['id'], 'CONFIRMED'),
                child: const Text('تأكيد',
                    style: TextStyle(color: Colors.white, fontSize: 12)),
              ),
            ],
          ),
        );
      },
    );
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

  Widget _buildSettingsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        FlatPressButton(
          backgroundColor: AppPalette.error50,
          borderColor: AppPalette.error600.withValues(alpha: 0.25),
          onTap: () => ref.read(authProvider.notifier).logout(),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.logout_rounded, color: AppPalette.error600, size: 18),
              SizedBox(width: 8),
              Text('تسجيل الخروج',
                  style: TextStyle(
                      color: AppPalette.error600, fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ],
    );
  }
}
