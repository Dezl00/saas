import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/auth_provider.dart';

class StorePushCampaignsPage extends ConsumerStatefulWidget {
  const StorePushCampaignsPage({super.key});

  @override
  ConsumerState<StorePushCampaignsPage> createState() => _StorePushCampaignsPageState();
}

class _StorePushCampaignsPageState extends ConsumerState<StorePushCampaignsPage> {
  List<Map<String, dynamic>> _campaigns = [];
  int _subscribers = 0;
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final response = await ref.read(apiClientProvider).dio.get('/store/push-notifications');
      final data = Map<String, dynamic>.from(response.data['data']);
      _campaigns = ((data['campaigns'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
      _subscribers = data['subscribersCount'] as int? ?? 0;
    } on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'تعذر تحميل الإشعارات'); }
    if (mounted) setState(() => _loading = false);
  }

  void _notice(String text) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text))); }

  Future<void> _compose() async {
    final title = TextEditingController();
    final body = TextEditingController();
    final link = TextEditingController();
    final image = TextEditingController();
    final values = await showDialog<List<String>>(context: context, builder: (context) => AlertDialog(
      title: const Text('إرسال إشعار'),
      content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: title, maxLength: 80, decoration: const InputDecoration(labelText: 'العنوان')),
        TextField(controller: body, maxLength: 240, maxLines: 3, decoration: const InputDecoration(labelText: 'نص الإشعار')),
        TextField(controller: link, decoration: const InputDecoration(labelText: 'رابط عند الضغط (اختياري)')),
        TextField(controller: image, keyboardType: TextInputType.url, decoration: const InputDecoration(labelText: 'رابط الصورة (اختياري)')),
        Align(alignment: Alignment.centerRight, child: Text('سيصل إلى $_subscribers مشترك')),
      ])),
      actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(context, [title.text.trim(), body.text.trim(), link.text.trim(), image.text.trim()]), child: const Text('إرسال'))],
    ));
    title.dispose(); body.dispose(); link.dispose(); image.dispose();
    if (values == null) return;
    if (values[0].isEmpty || values[1].isEmpty) { _notice('أدخل عنوان الإشعار ونصه'); return; }
    try {
      await ref.read(apiClientProvider).dio.post('/store/push-notifications', data: {'title': values[0], 'body': values[1], if (values[2].isNotEmpty) 'link': values[2], if (values[3].isNotEmpty) 'image': values[3]});
      _notice('تم إرسال الإشعار');
      await _load();
    } on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'تعذر إرسال الإشعار'); }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('الإشعارات وسجل الحملات'), actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))]),
    floatingActionButton: FloatingActionButton.extended(onPressed: _compose, icon: const Icon(Icons.send_outlined), label: const Text('إشعار جديد')),
    body: _loading ? const Center(child: CircularProgressIndicator()) : RefreshIndicator(onRefresh: _load, child: ListView(padding: const EdgeInsets.all(16), children: [
      Card(child: ListTile(leading: const Icon(Icons.people_alt_outlined), title: const Text('المشتركون'), trailing: Text('$_subscribers', style: Theme.of(context).textTheme.titleLarge))),
      const Padding(padding: EdgeInsets.symmetric(vertical: 12), child: Text('سجل الإرسال', style: TextStyle(fontWeight: FontWeight.bold))),
      if (_campaigns.isEmpty) const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('لم يتم إرسال حملات بعد'))),
      for (final c in _campaigns) Card(child: ListTile(
        leading: const CircleAvatar(child: Icon(Icons.notifications_active_outlined)),
        title: Text(c['title']?.toString() ?? ''), subtitle: Text('${c['body'] ?? ''}\n${c['successCount'] ?? 0} وصل • ${c['failureCount'] ?? 0} تعذر'), isThreeLine: true,
        trailing: Text('${c['targetCount'] ?? 0} مستهدف'),
      )),
    ])),
  );
}

class StoreDomainsPage extends ConsumerStatefulWidget {
  const StoreDomainsPage({super.key});
  @override
  ConsumerState<StoreDomainsPage> createState() => _StoreDomainsPageState();
}

class _StoreDomainsPageState extends ConsumerState<StoreDomainsPage> {
  List<Map<String, dynamic>> _domains = [];
  bool _canUse = false, _loading = true;
  @override
  void initState() { super.initState(); _load(); }
  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final r = await ref.read(apiClientProvider).dio.get('/store/domains');
      final d = Map<String, dynamic>.from(r.data['data']);
      _domains = ((d['domains'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
      _canUse = d['canUseDomain'] == true;
    } on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'تعذر تحميل النطاقات'); }
    if (mounted) setState(() => _loading = false);
  }
  void _notice(String s) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(s))); }
  Future<void> _add() async {
    final controller = TextEditingController();
    final domain = await showDialog<String>(context: context, builder: (c) => AlertDialog(title: const Text('ربط نطاق'), content: TextField(controller: controller, keyboardType: TextInputType.url, decoration: const InputDecoration(labelText: 'example.com')), actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(c, controller.text.trim()), child: const Text('إضافة'))]));
    controller.dispose(); if (domain == null || domain.isEmpty) return;
    try { await ref.read(apiClientProvider).dio.post('/store/domains', data: {'domain': domain}); _notice('تمت إضافة النطاق. حدّث سجلات DNS حسب التعليمات.'); await _load(); }
    on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'تعذر إضافة النطاق'); }
  }
  Future<void> _verify(Map<String, dynamic> d) async { try { await ref.read(apiClientProvider).dio.patch('/store/domains', data: {'id': d['id']}); _notice('تم التحقق من النطاق'); await _load(); } on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'لم يتم التحقق بعد'); } }
  Future<void> _delete(Map<String, dynamic> d) async {
    final yes = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: const Text('حذف النطاق'), content: Text('هل تريد فصل ${d['name']}؟'), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('حذف'))]));
    if (yes != true) return;
    try { await ref.read(apiClientProvider).dio.delete('/store/domains', queryParameters: {'id': d['id']}); await _load(); } on DioException catch (e) { _notice(e.response?.data?['error']?.toString() ?? 'تعذر حذف النطاق'); }
  }
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('النطاقات الخاصة'), actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))]), floatingActionButton: _canUse ? FloatingActionButton.extended(onPressed: _add, icon: const Icon(Icons.add_link), label: const Text('ربط نطاق')) : null,
    body: _loading ? const Center(child: CircularProgressIndicator()) : RefreshIndicator(onRefresh: _load, child: ListView(padding: const EdgeInsets.all(16), children: [
      if (!_canUse) const Card(child: ListTile(leading: Icon(Icons.lock_outline), title: Text('النطاق الخاص غير متاح في باقتك الحالية'))),
      const Text('النطاقات المربوطة', style: TextStyle(fontWeight: FontWeight.bold)),
      if (_domains.isEmpty) const Padding(padding: EdgeInsets.all(24), child: Center(child: Text('لا توجد نطاقات خاصة'))),
      for (final d in _domains) Card(child: ExpansionTile(leading: Icon(d['status'] == 'CONNECTED' ? Icons.verified_outlined : Icons.pending_outlined), title: Text(d['name'] ?? ''), subtitle: Text(d['status'] == 'CONNECTED' ? 'متصل' : 'بانتظار إعداد DNS'), children: [
        if (d['dnsRecords'] is Map) Padding(padding: const EdgeInsets.all(12), child: Text('سجلات DNS المطلوبة:\n${(d['dnsRecords'] as Map).entries.map((e) => '${e.key}: ${e.value}').join('\n')}')),
        Wrap(alignment: WrapAlignment.end, children: [if (d['status'] != 'CONNECTED') TextButton.icon(onPressed: () => _verify(d), icon: const Icon(Icons.verified_outlined), label: const Text('تحقق الآن')), TextButton.icon(onPressed: () => _delete(d), icon: const Icon(Icons.delete_outline), label: const Text('فصل النطاق'))]),
      ])),
    ])),
  );
}
