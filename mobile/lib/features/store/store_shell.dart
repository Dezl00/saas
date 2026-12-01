import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/flat_widgets.dart';
import '../auth/auth_provider.dart';

class StoreShell extends ConsumerStatefulWidget {
  const StoreShell({super.key});

  @override
  ConsumerState<StoreShell> createState() => _StoreShellState();
}

class _StoreShellState extends ConsumerState<StoreShell> {
  int _tab = 0;
  bool _offline = false;
  Map<String, dynamic>? _dashboard;
  List<dynamic> _orders = [];
  List<dynamic> _items = [];

  @override
  void initState() {
    super.initState();
    _loadLocalFirst();
  }

  Future<void> _loadLocalFirst() async {
    final sync = ref.read(syncEngineProvider);
    final cachedDash = await sync.readCache<Map<String, dynamic>>('store_dashboard');
    final cachedSync = await sync.readCache<Map<String, dynamic>>('store_sync');
    if (mounted) {
      setState(() {
        _dashboard = cachedDash;
        _orders = (cachedSync?['orders'] as List?) ?? [];
        _items = (cachedSync?['menuItems'] as List?) ?? [];
      });
    }
    await _syncInBackground();
  }

  Future<void> _syncInBackground() async {
    final sync = ref.read(syncEngineProvider);
    final online = await sync.isOnline();
    if (!online) {
      if (mounted) setState(() => _offline = true);
      return;
    }
    if (mounted) setState(() => _offline = false);

    await sync.flushQueue();
    final api = ref.read(apiClientProvider);

    try {
      final dashRes = await api.dio.get('/store/dashboard');
      if (dashRes.data['ok'] == true) {
        final d = Map<String, dynamic>.from(dashRes.data['data']);
        await sync.writeCache('store_dashboard', d);
        if (mounted) setState(() => _dashboard = d);
      }

      final lastSync = await sync.readCache<String>('last_sync_at');
      final syncRes = await api.dio.get(
        '/sync',
        queryParameters: {
          if (lastSync != null) 'since': lastSync,
          'includeIds': '1',
        },
      );
      if (syncRes.data['ok'] == true) {
        final payload = syncRes.data['data'];
        await sync.writeCache('last_sync_at', payload['serverTime']);
        final changes = Map<String, dynamic>.from(payload['changes']);
        if ((changes['orders'] as List).isNotEmpty ||
            (changes['menuItems'] as List).isNotEmpty ||
            lastSync == null) {
          await sync.writeCache('store_sync', changes);
          if (mounted) {
            setState(() {
              if ((changes['orders'] as List).isNotEmpty) _orders = changes['orders'];
              if ((changes['menuItems'] as List).isNotEmpty) _items = changes['menuItems'];
            });
          }
        }
      }
    } catch (_) {}
  }

  Future<void> _updateOrderStatusOptimistic(String orderId, String newStatus) async {
    setState(() {
      _orders = _orders.map((o) {
        if (o['id'] == orderId) return {...o, 'status': newStatus};
        return o;
      }).toList();
    });

    await ref.read(syncEngineProvider).mutateOrQueue(
      method: 'PATCH',
      path: '/store/orders/$orderId',
      body: {'status': newStatus},
    );
  }

  Future<void> _toggleItemOptimistic(String itemId, bool current) async {
    setState(() {
      _items = _items.map((i) {
        if (i['id'] == itemId) return {...i, 'isAvailable': !current};
        return i;
      }).toList();
    });

    await ref.read(syncEngineProvider).mutateOrQueue(
      method: 'PATCH',
      path: '/store/items',
      body: {'id': itemId, 'isAvailable': !current},
    );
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
                style: TextStyle(color: AppPalette.warning600, fontSize: 11, fontWeight: FontWeight.w600),
              ),
            ),
          if (isImpersonating)
            IconButton(
              icon: const Icon(LucideIcons.arrowRight),
              tooltip: 'العودة للأدمن',
              onPressed: () => ref.read(authProvider.notifier).impersonateStore(null),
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
            BottomNavigationBarItem(icon: Icon(LucideIcons.house), label: 'الرئيسية'),
            BottomNavigationBarItem(icon: Icon(LucideIcons.shoppingBag), label: 'الطلبات'),
            BottomNavigationBarItem(icon: Icon(LucideIcons.utensilsCrossed), label: 'المنتجات'),
            BottomNavigationBarItem(icon: Icon(LucideIcons.settings), label: 'المزيد'),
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
            _statCard('إجمالي الطلبات', '${stats?['ordersCount'] ?? 0}', LucideIcons.shoppingBag),
            _statCard('المبيعات', '${stats?['totalRevenue'] ?? 0}', LucideIcons.dollarSign),
            _statCard('الأقسام', '${stats?['categoriesCount'] ?? 0}', LucideIcons.folderTree),
            _statCard('الأصناف', '${stats?['menuItemsCount'] ?? 0}', LucideIcons.utensilsCrossed),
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
              Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
              Text(title, style: const TextStyle(fontSize: 12, color: AppPalette.surface500)),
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
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${order['total']} • ${order['status']}',
                      style: const TextStyle(color: AppPalette.surface500, fontSize: 13),
                    ),
                  ],
                ),
              ),
              FlatPressButton(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                radius: 12,
                onTap: () => _updateOrderStatusOptimistic(order['id'], 'CONFIRMED'),
                child: const Text('تأكيد', style: TextStyle(color: Colors.white, fontSize: 12)),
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
                    Text(item['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text('${item['price']}', style: const TextStyle(color: AppPalette.surface500, fontSize: 13)),
                  ],
                ),
              ),
              Switch(
                value: available,
                onChanged: (_) => _toggleItemOptimistic(item['id'], available),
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
              Icon(LucideIcons.logOut, color: AppPalette.error600, size: 18),
              SizedBox(width: 8),
              Text('تسجيل الخروج', style: TextStyle(color: AppPalette.error600, fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ],
    );
  }
}
