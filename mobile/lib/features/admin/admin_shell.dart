import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/flat_widgets.dart';
import '../auth/auth_provider.dart';
import 'management_hub.dart';

class AdminShell extends ConsumerStatefulWidget {
  const AdminShell({super.key});

  @override
  ConsumerState<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends ConsumerState<AdminShell> {
  int _tab = 0;
  Map<String, dynamic>? _stats;
  List<dynamic> _stores = [];
  List<dynamic> _payments = [];

  @override
  void initState() {
    super.initState();
    _loadCachedThenSync();
  }

  Future<void> _loadCachedThenSync() async {
    final sync = ref.read(syncEngineProvider);
    final cachedStats =
        await sync.readCache<Map<String, dynamic>>('admin_stats');
    final cachedStores = await sync.readCache<List<dynamic>>('admin_stores');
    if (mounted) {
      setState(() {
        _stats = cachedStats;
        _stores = cachedStores ?? [];
      });
    }
    await _refresh();
  }

  Future<void> _refresh() async {
    final api = ref.read(apiClientProvider);
    final sync = ref.read(syncEngineProvider);
    Future<void> load(Future<void> Function() action) async {
      try {
        await action();
      } on DioException {
        if (mounted)
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('تعذر تحميل بعض بيانات الإدارة')),
          );
      }
    }

    await Future.wait([
      load(() async {
        final res = await api.dio.get('/admin/stats');
        final stats = Map<String, dynamic>.from(res.data['data']);
        await sync.writeCache('admin_stats', stats);
        if (mounted) setState(() => _stats = stats);
      }),
      load(() async {
        final stores = await api.pages('/admin/stores', 'stores');
        await sync.writeCache('admin_stores', stores);
        if (mounted) setState(() => _stores = stores);
      }),
      load(() async {
        final requests = await api.pages('/admin/payment-requests', 'requests',
            query: {'status': 'PENDING'});
        if (mounted) setState(() => _payments = requests);
      }),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('لوحة الأدمن')),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: IndexedStack(
          index: _tab,
          children: [
            _buildOverview(),
            _buildStoresTab(),
            _buildPaymentsTab(),
            const AdminManagementHub(),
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
                icon: Icon(Icons.dashboard_outlined), label: 'الرئيسية'),
            BottomNavigationBarItem(
                icon: Icon(Icons.store_outlined), label: 'المتاجر'),
            BottomNavigationBarItem(
                icon: Icon(Icons.receipt_long_outlined), label: 'المدفوعات'),
            BottomNavigationBarItem(
                icon: Icon(Icons.tune_outlined), label: 'الإدارة'),
          ],
        ),
      ),
    );
  }

  Widget _buildOverview() {
    final s = _stats?['stats'] as Map<String, dynamic>?;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          childAspectRatio: 1.5,
          children: [
            _card('المستخدمون', '${s?['usersCount'] ?? 0}'),
            _card('المتاجر', '${s?['storesCount'] ?? 0}'),
            _card('الطلبات', '${s?['ordersCount'] ?? 0}'),
            _card('طلبات دفع معلقة', '${s?['pendingPaymentsCount'] ?? 0}'),
          ],
        ),
      ],
    );
  }

  Widget _card(String label, String value) {
    return FlatCard(
      color: AppPalette.surface50,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label,
              style:
                  const TextStyle(color: AppPalette.surface500, fontSize: 13)),
          Text(value,
              style:
                  const TextStyle(fontSize: 22, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  Widget _buildStoresTab() {
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _stores.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, idx) {
        final store = _stores[idx];
        return FlatCard(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(store['name'] ?? '',
                        style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text(
                      '${store['subdomain'] ?? '-'} • ${store['status']}',
                      style: const TextStyle(
                          color: AppPalette.surface500, fontSize: 12),
                    ),
                  ],
                ),
              ),
              FlatPressButton(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                radius: 12,
                onTap: () => ref
                    .read(authProvider.notifier)
                    .impersonateStore(store['id']),
                child: const Text('دخول',
                    style: TextStyle(color: Colors.white, fontSize: 12)),
              ),
              PopupMenuButton<String>(
                tooltip: 'إجراءات المتجر',
                onSelected: (action) {
                  if (action == 'status') _toggleStoreStatus(store);
                  if (action == 'plan') _assignStorePlan(store);
                },
                itemBuilder: (_) => [
                  PopupMenuItem(value: 'status', child: Text(store['status'] == 'ACTIVE' ? 'إيقاف المتجر' : 'تفعيل المتجر')),
                  const PopupMenuItem(value: 'plan', child: Text('تعيين باقة')),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _toggleStoreStatus(Map<String, dynamic> store) async {
    try {
      await ref.read(apiClientProvider).dio.patch('/admin/stores', data: {
        'id': store['id'],
        'status': store['status'] == 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      });
      await _refresh();
    } on DioException {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تعذر تحديث حالة المتجر')));
    }
  }

  Future<void> _assignStorePlan(Map<String, dynamic> store) async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/admin/plans');
      final plans = (response.data['data']['plans'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
      if (plans.isEmpty || !mounted) return;
      String? selected = plans.first['id']?.toString();
      final planId = await showDialog<String>(context: context, builder: (context) => StatefulBuilder(builder: (context, setDialog) => AlertDialog(
        title: const Text('تعيين باقة'),
        content: DropdownButtonFormField<String>(value: selected, items: plans.map((p) => DropdownMenuItem(value: p['id'].toString(), child: Text('${p['name']} • ${p['price']}'))).toList(), onChanged: (value) => setDialog(() => selected = value)),
        actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(context, selected), child: const Text('تعيين'))],
      )));
      if (planId == null) return;
      await ref.read(apiClientProvider).dio.patch('/admin/stores', data: {'id': store['id'], 'planId': planId});
      await _refresh();
    } on DioException {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تعذر تعيين الباقة')));
    }
  }

  Widget _buildPaymentsTab() {
    if (_payments.isEmpty)
      return const Center(child: Text('لا توجد طلبات دفع معلقة'));
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _payments.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, idx) {
        final req = _payments[idx];
        return FlatCard(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(req['store']?['name'] ?? '',
                        style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text('${req['plan']?['name']} • ${req['amount']}',
                        style: const TextStyle(
                            color: AppPalette.surface500, fontSize: 13)),
                  ],
                ),
              ),
              FlatPressButton(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                radius: 12,
                onTap: () async {
                  try {
                    await ref
                        .read(apiClientProvider)
                        .dio
                        .patch('/admin/payment-requests', data: {
                      'id': req['id'],
                      'status': 'APPROVED',
                    });
                  } on DioException {
                    if (context.mounted)
                      ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('تعذر اعتماد الطلب')));
                  }
                  if (mounted) await _refresh();
                },
                child: const Text('تفعيل',
                    style: TextStyle(color: Colors.white, fontSize: 12)),
              ),
            ],
          ),
        );
      },
    );
  }

}
