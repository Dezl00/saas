import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../auth/auth_provider.dart';
import '../../core/widgets/image_upload_field.dart';
import '../store/ai_menu_scan_page.dart';

class AdminManagementHub extends ConsumerWidget {
  const AdminManagementHub({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => ListView(padding: const EdgeInsets.all(16), children: [
    const Text('إدارة المنصة', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
    const SizedBox(height: 12),
    _AdminTile('المستخدمون', Icons.people_outline, () => _push(context, const _AdminListPage(kind: _AdminKind.users))),
    _AdminTile('إدارة المتاجر', Icons.store_mall_directory_outlined, () => _push(context, const _AdminStoresPage())),
    _AdminTile('الباقات', Icons.workspace_premium_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.plans))),
    _AdminTile('طلبات الدفع', Icons.receipt_long_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.payments))),
    _AdminTile('إشعارات الإدارة', Icons.notifications_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.notifications))),
    _AdminTile('بحث عن متجر أو مستخدم', Icons.search, () => _push(context, const _AdminSearchPage())),
    _AdminTile('مظهر لوحة الإدارة', Icons.palette_outlined, () => _push(context, const _AdminSettingsPage(appearance: true))),
    _AdminTile('إعدادات المنصة', Icons.settings_outlined, () => _push(context, const _AdminSettingsPage(appearance: false))),
    const Divider(height: 28),
    _AdminTile('طرق الدفع', Icons.credit_card_outlined, () => _push(context, const _AdminPaymentMethodsPage())),
    _AdminTile('المنتجات الافتراضية', Icons.inventory_2_outlined, () => _push(context, const _AdminDefaultProductsPage())),
    _AdminTile('إنشاء متجر', Icons.add_business_outlined, () => _push(context, const _AdminCreateStorePage())),
    _AdminTile('معاينة التسجيل الأولي', Icons.preview_outlined, () => _push(context, const _OnboardingPreviewPage())),
    _AdminTile('تسجيل الخروج', Icons.logout, () => ref.read(authProvider.notifier).logout(), danger: true),
  ]);
  void _push(BuildContext c, Widget page) => Navigator.push(c, MaterialPageRoute(builder: (_) => page));
}

class _AdminTile extends StatelessWidget {
  final String title; final IconData icon; final VoidCallback onTap; final bool danger;
  const _AdminTile(this.title, this.icon, this.onTap, {this.danger = false});
  @override Widget build(BuildContext context) => Card(margin: const EdgeInsets.only(top: 7), child: ListTile(leading: Icon(icon, color: danger ? Colors.red : null), title: Text(title, style: TextStyle(color: danger ? Colors.red : null)), trailing: const Icon(Icons.chevron_left), onTap: onTap));
}

enum _AdminKind { users, plans, payments, notifications }

class _AdminListPage extends ConsumerStatefulWidget {
  final _AdminKind kind;
  const _AdminListPage({required this.kind});
  @override ConsumerState<_AdminListPage> createState() => _AdminListPageState();
}

class _AdminListPageState extends ConsumerState<_AdminListPage> {
  List<Map<String, dynamic>> _rows = [];
  bool _loading = true;
  String _paymentStatus = 'PENDING';
  String get _title => switch(widget.kind) { _AdminKind.users => 'المستخدمون', _AdminKind.plans => 'الباقات', _AdminKind.payments => 'طلبات الدفع', _AdminKind.notifications => 'الإشعارات' };
  @override void initState() { super.initState(); _load(); }
  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      switch(widget.kind) {
        case _AdminKind.users: _rows = (await api.pages('/admin/users', 'users')).map((e) => Map<String,dynamic>.from(e)).toList(); break;
        case _AdminKind.plans: final r = await api.dio.get('/admin/plans'); _rows = ((r.data['data']['plans'] as List?) ?? []).map((e)=>Map<String,dynamic>.from(e)).toList(); break;
        case _AdminKind.payments: _rows = (await api.pages('/admin/payment-requests', 'requests', query: {'status':_paymentStatus})).map((e)=>Map<String,dynamic>.from(e)).toList(); break;
        case _AdminKind.notifications: final r=await api.dio.get('/admin/notifications'); _rows=((r.data['data']['notifications'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList(); break;
      }
    } on DioException catch(e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تحميل البيانات' : 'تعذر تحميل البيانات'); }
    if(mounted) setState(()=>_loading=false);
  }
  void _notice(String t){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(t)));}
  Future<void> _setUserStatus(Map<String,dynamic> row)async{try{await ref.read(apiClientProvider).dio.patch('/admin/users',data:{'id':row['id'],'status':row['status']=='ACTIVE'?'SUSPENDED':'ACTIVE'});await _load();}catch(_){_notice('تعذر تحديث المستخدم');}}
  Future<void> _deleteUser(Map<String,dynamic> row)async{if(!await _confirm('حذف المستخدم ${row['name']} نهائيًا؟'))return;try{await ref.read(apiClientProvider).dio.delete('/admin/users',queryParameters:{'id':row['id']});await _load();}catch(_){_notice('تعذر حذف المستخدم');}}
  Future<void> _changeUserPassword(Map<String,dynamic> row) async {
    final password = TextEditingController();
    final next = await showDialog<String>(context: context, builder: (context) => AlertDialog(
      title: Text('تغيير كلمة مرور ${row['name'] ?? 'المستخدم'}'),
      content: TextField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور الجديدة (6 أحرف على الأقل)')),
      actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(context, password.text), child: const Text('حفظ'))],
    ));
    password.dispose();
    if (next == null) return;
    if (next.trim().length < 6) return _notice('كلمة المرور يجب ألا تقل عن 6 أحرف');
    try { await ref.read(apiClientProvider).dio.patch('/admin/users', data: {'id': row['id'], 'password': next}); _notice('تم تغيير كلمة المرور'); }
    catch (_) { _notice('تعذر تغيير كلمة المرور'); }
  }
  Future<bool> _confirm(String text)async=>await showDialog<bool>(context:context,builder:(c)=>AlertDialog(title:const Text('تأكيد الإجراء'),content:Text(text),actions:[TextButton(onPressed:()=>Navigator.pop(c,false),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,true),child:const Text('تأكيد'))]))??false;
  Future<void> _paymentAction(Map<String,dynamic> row,String status)async{try{await ref.read(apiClientProvider).dio.patch('/admin/payment-requests',data:{'id':row['id'],'status':status});_notice(status=='APPROVED'?'تم اعتماد الطلب':'تم رفض الطلب');await _load();}catch(e){_notice('تعذر معالجة طلب الدفع');}}
  Future<void> _planEditor([Map<String, dynamic>? row]) async {
    final name = TextEditingController(text: row?['name']?.toString() ?? '');
    final price = TextEditingController(text: row?['price']?.toString() ?? '');
    final days = TextEditingController(text: row?['durationDays']?.toString() ?? '30');
    final order = TextEditingController(text: row?['sortOrder']?.toString() ?? '0');
    final description = TextEditingController(text: row?['description']?.toString() ?? '');
    final productLimit = TextEditingController();
    final branchLimit = TextEditingController();
    final staffLimit = TextEditingController();
    final rawFeatures = row?['features'];
    final features = <String, dynamic>{
      'products': rawFeatures is Map ? rawFeatures['products'] ?? -1 : -1,
      'branches': rawFeatures is Map ? rawFeatures['branches'] ?? 1 : 1,
      'staff': rawFeatures is Map ? rawFeatures['staff'] ?? 1 : 1,
      'qr': rawFeatures is Map && rawFeatures['qr'] == true,
      'reports': rawFeatures is Map && rawFeatures['reports'] == true,
      'ai': rawFeatures is Map && rawFeatures['ai'] == true,
      'customDomain': rawFeatures is Map && rawFeatures['customDomain'] == true,
      'removeBranding': rawFeatures is Map && rawFeatures['removeBranding'] == true,
    };
    productLimit.text = features['products'].toString();
    branchLimit.text = features['branches'].toString();
    staffLimit.text = features['staff'].toString();
    var isActive = row?['isActive'] != false;
    final values = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          title: Text(row == null ? 'إضافة باقة' : 'تعديل الباقة'),
          content: SizedBox(
            width: 520,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(controller: name, decoration: const InputDecoration(labelText: 'اسم الباقة')),
                  TextField(controller: price, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'السعر')),
                  TextField(controller: days, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'المدة بالأيام')),
                  TextField(controller: order, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'الترتيب')),
                  TextField(controller: description, decoration: const InputDecoration(labelText: 'الوصف')),
                  const Divider(),
                  TextField(controller: productLimit, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'حد الأصناف (-1 بلا حد)'), onChanged: (value) => features['products'] = int.tryParse(value) ?? -1),
                  TextField(controller: branchLimit, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'حد الفروع'), onChanged: (value) => features['branches'] = int.tryParse(value) ?? 1),
                  TextField(controller: staffLimit, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'حد الموظفين'), onChanged: (value) => features['staff'] = int.tryParse(value) ?? 1),
                  for (final entry in const <(String, String)>[
                    ('qr', 'QR Code الطاولات'),
                    ('reports', 'التقارير المتقدمة'),
                    ('ai', 'ميزات الذكاء الاصطناعي'),
                    ('customDomain', 'الدومين المخصص'),
                    ('removeBranding', 'إزالة العلامة التجارية'),
                  ])
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(entry.$2),
                      value: features[entry.$1] == true,
                      onChanged: (value) => setDialogState(() => features[entry.$1] = value),
                    ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('الباقة مفعلة'),
                    value: isActive,
                    onChanged: (value) => setDialogState(() => isActive = value),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('إلغاء')),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, {
                'name': name.text.trim(),
                'price': num.tryParse(price.text) ?? 0,
                'durationDays': int.tryParse(days.text) ?? 30,
                'sortOrder': int.tryParse(order.text) ?? 0,
                'description': description.text.trim(),
                'features': features,
                'isActive': isActive,
              }),
              child: const Text('حفظ'),
            ),
          ],
        ),
      ),
    );
    for (final controller in [name, price, days, order, description, productLimit, branchLimit, staffLimit]) { controller.dispose(); }
    if (values == null) return;
    try {
      final data = {...values, if (row != null) 'id': row['id']};
      await ref.read(apiClientProvider).dio.request(
        '/admin/plans',
        data: data,
        options: Options(method: row == null ? 'POST' : 'PATCH'),
      );
      await _load();
    } catch (_) {
      _notice('تعذر حفظ الباقة');
    }
  }
  Future<void> _togglePlan(Map<String,dynamic> row)async{try{await ref.read(apiClientProvider).dio.patch('/admin/plans',data:{'id':row['id'],'isActive':row['isActive']!=true});await _load();}catch(_){_notice('تعذر تحديث الباقة');}}
  Future<void> _markRead([String? id])async{try{await ref.read(apiClientProvider).dio.patch('/admin/notifications',data:{if(id!=null)'id':id});await _load();}catch(_){_notice('تعذر تحديث الإشعار');}}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:Text(_title),actions:[if(widget.kind==_AdminKind.plans)IconButton(onPressed:()=>_planEditor(),icon:const Icon(Icons.add)),if(widget.kind==_AdminKind.notifications)IconButton(onPressed:()=>_markRead(),tooltip:'تحديد الكل كمقروء',icon:const Icon(Icons.done_all)),IconButton(onPressed:_load,icon:const Icon(Icons.refresh))]),body:Column(children:[if(widget.kind==_AdminKind.payments)Padding(padding:const EdgeInsets.all(8),child:SegmentedButton<String>(segments:const [ButtonSegment(value:'PENDING',label:Text('معلّقة')),ButtonSegment(value:'APPROVED',label:Text('مقبولة')),ButtonSegment(value:'REJECTED',label:Text('مرفوضة'))],selected:{_paymentStatus},onSelectionChanged:(v){setState(()=>_paymentStatus=v.first);_load();})),Expanded(child:_loading?const Center(child:CircularProgressIndicator()):RefreshIndicator(onRefresh:_load,child:_rows.isEmpty?ListView(children:const [SizedBox(height:180),Center(child:Text('لا توجد بيانات'))]):ListView.builder(padding:const EdgeInsets.all(12),itemCount:_rows.length,itemBuilder:(context,i)=>_buildRow(_rows[i]))))]));
  Widget _buildRow(Map<String,dynamic> row){switch(widget.kind){case _AdminKind.users:return Card(child:ListTile(title:Text(row['name']??''),subtitle:Text('${row['email']??''} • ${row['status']??''}'),trailing:PopupMenuButton<String>(onSelected:(v){if(v=='toggle')_setUserStatus(row);if(v=='password')_changeUserPassword(row);if(v=='delete')_deleteUser(row);},itemBuilder:(_)=>[const PopupMenuItem(value:'toggle',child:Text('تغيير الحالة')),const PopupMenuItem(value:'password',child:Text('تغيير كلمة المرور')),const PopupMenuItem(value:'delete',child:Text('حذف نهائي'))])));case _AdminKind.plans:return Card(child:ListTile(title:Text(row['name']??''),subtitle:Text('${row['price']} • ${row['durationDays']} يوم • ${row['isActive']==true?'مفعّلة':'متوقفة'}'),onTap:()=>_planEditor(row),trailing:Switch(value:row['isActive']==true,onChanged:(_)=>_togglePlan(row))));case _AdminKind.payments:return Card(child:ListTile(title:Text(row['store']?['name']??''),subtitle:Text('${row['plan']?['name']??''} • ${row['amount']} • ${row['status']}'),onTap:()=>_showPayment(row),trailing:row['status']=='PENDING'?PopupMenuButton<String>(onSelected:(v)=>_paymentAction(row,v),itemBuilder:(_)=>[const PopupMenuItem(value:'APPROVED',child:Text('اعتماد')),const PopupMenuItem(value:'REJECTED',child:Text('رفض'))]):null));case _AdminKind.notifications:return Card(child:ListTile(leading:Icon(row['isRead']==true?Icons.notifications_none:Icons.notifications_active,color:row['isRead']==true?null:Theme.of(context).colorScheme.primary),title:Text(row['title']??''),subtitle:Text(row['message']??''),onTap:()async{if(row['isRead']!=true)await _markRead(row['id']);final link=row['link']?.toString();if(link!=null&&link.isNotEmpty){final uri=Uri.tryParse(link);await launchUrl(uri?.hasScheme==true?uri!:Uri.parse('https://almenu.pro$link'),mode:LaunchMode.externalApplication);}}));}}
  Future<void> _showPayment(Map<String, dynamic> row) async {
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('طلب دفع • ${row['store']?['name'] ?? ''}'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('الباقة: ${row['plan']?['name'] ?? '-'}'),
              Text('طريقة الدفع: ${row['method']?['name'] ?? '-'}'),
              Text('المبلغ: ${row['amount']}'),
              Text('رقم العملية: ${row['transactionId'] ?? '-'}'),
              const SizedBox(height: 12),
              if (row['receiptImage'] != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.network(
                    row['receiptImage'].toString(),
                    height: 220,
                    width: double.infinity,
                    fit: BoxFit.contain,
                    errorBuilder: (_, __, ___) => const SizedBox(
                      height: 100,
                      child: Center(child: Text('تعذر عرض الإيصال')),
                    ),
                  ),
                )
              else
                const Text('لا يوجد إيصال مرفق'),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('إغلاق'),
          ),
          if (row['status'] == 'PENDING')
            TextButton(
              onPressed: () {
                Navigator.pop(context);
                _paymentAction(row, 'REJECTED');
              },
              child: const Text('رفض'),
            ),
          if (row['status'] == 'PENDING')
            FilledButton(
              onPressed: () {
                Navigator.pop(context);
                _paymentAction(row, 'APPROVED');
              },
              child: const Text('اعتماد'),
            ),
        ],
      ),
    );
  }
}

class _AdminSearchPage extends ConsumerStatefulWidget{const _AdminSearchPage();@override ConsumerState<_AdminSearchPage> createState()=>_AdminSearchPageState();}
class _AdminSearchPageState extends ConsumerState<_AdminSearchPage>{final _controller=TextEditingController();List<Map<String,dynamic>> _stores=[],_users=[];bool _loading=false;
@override void dispose(){_controller.dispose();super.dispose();}
Future<void> _search()async{final q=_controller.text.trim();if(q.length<2)return;setState(()=>_loading=true);try{final r=await ref.read(apiClientProvider).dio.get('/admin/search',queryParameters:{'q':q});_stores=((r.data['data']['stores'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();_users=((r.data['data']['users'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر البحث')));}if(mounted)setState(()=>_loading=false);}
@override
Widget build(BuildContext context) => Scaffold(
  appBar: AppBar(title: const Text('بحث الإدارة')),
  body: Column(
    children: [
      Padding(
        padding: const EdgeInsets.all(12),
        child: TextField(
          controller: _controller,
          decoration: InputDecoration(
            labelText: 'اسم المتجر أو المستخدم أو البريد',
            suffixIcon: IconButton(onPressed: _search, icon: const Icon(Icons.search)),
          ),
          onSubmitted: (_) => _search(),
        ),
      ),
      if (_loading) const LinearProgressIndicator(),
      Expanded(
        child: ListView(
          children: [
            const ListTile(
              title: Text('المتاجر', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
            for (final store in _stores)
              ListTile(
                title: Text(store['name'] ?? ''),
                subtitle: Text('${store['subdomain'] ?? ''} • ${store['status'] ?? ''}'),
                trailing: IconButton(
                  icon: const Icon(Icons.login),
                  onPressed: () => ref.read(authProvider.notifier).impersonateStore(store['id']),
                ),
              ),
            const ListTile(
              title: Text('المستخدمون', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
            for (final user in _users)
              ListTile(
                title: Text(user['name'] ?? ''),
                subtitle: Text('${user['email'] ?? ''} • ${user['status'] ?? ''}'),
              ),
          ],
        ),
      ),
    ],
  ),
);
}

class _AdminSettingsPage extends ConsumerStatefulWidget{final bool appearance;const _AdminSettingsPage({required this.appearance});@override ConsumerState<_AdminSettingsPage> createState()=>_AdminSettingsPageState();}
class _AdminSettingsPageState extends ConsumerState<_AdminSettingsPage>{Map<String,dynamic> _values={};bool _loading=true;final _text=<String,TextEditingController>{};final _bools=<String,bool>{};static const _appearanceFields=['dashboardTheme','dashboardFont','dashboardCustomColor'];static const _platformText=['name','logo','supportWhatsapp'];static const _platformBool=['enableEmailOtp','enablePhoneOtp'];static const _platformNumbers=['trialDays','graceDays','archiveDays'];
@override void initState(){super.initState();_load();}
Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get(widget.appearance?'/admin/appearance':'/admin/settings');final raw=widget.appearance?r.data['data']['setting']:r.data['data']['settings'];_values=raw==null?{}:Map<String,dynamic>.from(raw);for(final k in _keys){_text[k]?.dispose();_text[k]=TextEditingController(text:_values[k]?.toString()??'');}for(final k in _boolKeys){_bools[k]=_values[k]==true;}}catch(_){}if(mounted)setState(()=>_loading=false);}
List<String> get _keys=>widget.appearance?_appearanceFields:[..._platformText,..._platformNumbers];List<String> get _boolKeys=>widget.appearance?[]:_platformBool;
@override void dispose(){for(final c in _text.values){c.dispose();}super.dispose();}
Future<void> _save()async{final path=widget.appearance?'/admin/appearance':'/admin/settings';final body=<String,dynamic>{};for(final k in _keys){final v=_text[k]!.text.trim();body[k]=_platformNumbers.contains(k)?int.tryParse(v):v;}body.addAll(_bools);try{await ref.read(apiClientProvider).dio.patch(path,data:body);if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تم الحفظ')));await _load();}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر حفظ الإعدادات')));}}
@override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:Text(widget.appearance?'مظهر لوحة الإدارة':'إعدادات المنصة'),actions:[IconButton(onPressed:_save,icon:const Icon(Icons.save_outlined))]),body:_loading?const Center(child:CircularProgressIndicator()):ListView(padding:const EdgeInsets.all(16),children:[for(final k in _keys)Padding(padding:const EdgeInsets.only(bottom:10),child:TextField(controller:_text[k],decoration:InputDecoration(labelText:_label(k)))),for(final k in _boolKeys)SwitchListTile(title:Text(_label(k)),value:_bools[k]??false,onChanged:(v)=>setState(()=>_bools[k]=v)),FilledButton.icon(onPressed:_save,icon:const Icon(Icons.save),label:const Text('حفظ'))]));
String _label(String k)=>switch(k){'dashboardTheme'=>'قالب لوحة الإدارة','dashboardFont'=>'خط لوحة الإدارة','dashboardCustomColor'=>'اللون المخصص','name'=>'اسم المنصة','logo'=>'رابط الشعار','supportWhatsapp'=>'واتساب الدعم','enableEmailOtp'=>'التحقق بالبريد','enablePhoneOtp'=>'التحقق بالهاتف','trialDays'=>'أيام التجربة','graceDays'=>'أيام السماح','archiveDays'=>'أيام الأرشفة',_=>k};}

class _AdminStoresPage extends ConsumerStatefulWidget {
  const _AdminStoresPage();
  @override
  ConsumerState<_AdminStoresPage> createState() => _AdminStoresPageState();
}

class _AdminStoresPageState extends ConsumerState<_AdminStoresPage> {
  final _search = TextEditingController();
  List<Map<String, dynamic>> _stores = [];
  bool _loading = true;
  String _status = 'ALL';
  @override void initState() { super.initState(); _load(); }
  @override void dispose() { _search.dispose(); super.dispose(); }
  void _notice(String value) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(value))); }
  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final query = <String, dynamic>{'limit': 50, if (_search.text.trim().isNotEmpty) 'q': _search.text.trim(), if (_status != 'ALL') 'status': _status};
      _stores = (await ref.read(apiClientProvider).pages('/admin/stores', 'stores', query: query)).map((e) => Map<String, dynamic>.from(e)).toList();
    } on DioException catch (e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تحميل المتاجر' : 'تعذر تحميل المتاجر'); }
    if (mounted) setState(() => _loading = false);
  }
  Future<void> _update(Map<String, dynamic> store, Map<String, dynamic> data) async {
    try { await ref.read(apiClientProvider).dio.patch('/admin/stores', data: {'id': store['id'], ...data}); await _load(); }
    on DioException catch (e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تحديث المتجر' : 'تعذر تحديث المتجر'); }
  }
  Future<void> _assignPlan(Map<String, dynamic> store) async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/admin/plans');
      final plans = ((response.data['data']['plans'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
      if (plans.isEmpty || !mounted) { _notice('لا توجد باقات متاحة'); return; }
      String? selected = store['subscription']?['plan']?['id']?.toString() ?? plans.first['id']?.toString();
      final id = await showDialog<String>(context: context, builder: (c) => StatefulBuilder(builder: (c, setDialog) => AlertDialog(title: Text('باقة متجر ${store['name'] ?? ''}'), content: DropdownButtonFormField<String>(value: selected, items: plans.map((p) => DropdownMenuItem(value: p['id'].toString(), child: Text('${p['name']} • ${p['price']}'))).toList(), onChanged: (v) => setDialog(() => selected = v)), actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(c, selected), child: const Text('تعيين'))])));
      if (id != null) await _update(store, {'planId': id});
    } on DioException catch (e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تحميل الباقات' : 'تعذر تحميل الباقات'); }
  }
  @override Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('إدارة المتاجر'), actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))]),
    body: Column(children: [
      Padding(padding: const EdgeInsets.fromLTRB(12, 12, 12, 4), child: TextField(controller: _search, textInputAction: TextInputAction.search, onSubmitted: (_) => _load(), decoration: InputDecoration(labelText: 'ابحث بالاسم أو الرابط', prefixIcon: const Icon(Icons.search), suffixIcon: IconButton(onPressed: _load, icon: const Icon(Icons.arrow_forward))))),
      Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: SegmentedButton<String>(segments: const [ButtonSegment(value: 'ALL', label: Text('الكل')), ButtonSegment(value: 'ACTIVE', label: Text('مفعّل')), ButtonSegment(value: 'SUSPENDED', label: Text('موقوف'))], selected: {_status}, onSelectionChanged: (v) { setState(() => _status = v.first); _load(); })),
      Expanded(child: _loading ? const Center(child: CircularProgressIndicator()) : RefreshIndicator(onRefresh: _load, child: _stores.isEmpty ? ListView(children: const [SizedBox(height: 180), Center(child: Text('لا توجد متاجر'))]) : ListView.builder(padding: const EdgeInsets.all(12), itemCount: _stores.length, itemBuilder: (context, index) {
        final store = _stores[index]; final active = store['status'] == 'ACTIVE';
        return Card(child: Column(children: [ListTile(title: Text(store['name']?.toString() ?? ''), subtitle: Text('${store['subdomain'] ?? '-'} • ${store['user']?['name'] ?? '-'}\n${store['user']?['email'] ?? ''} • ${store['subscription']?['plan']?['name'] ?? 'بلا باقة'}'), isThreeLine: true, trailing: PopupMenuButton<String>(onSelected: (v) { if (v == 'status') _update(store, {'status': active ? 'SUSPENDED' : 'ACTIVE'}); if (v == 'plan') _assignPlan(store); if (v == 'enter') ref.read(authProvider.notifier).impersonateStore(store['id']); }, itemBuilder: (_) => [PopupMenuItem(value: 'status', child: Text(active ? 'إيقاف المتجر' : 'تفعيل المتجر')), const PopupMenuItem(value: 'plan', child: Text('تعيين باقة')), const PopupMenuItem(value: 'enter', child: Text('دخول إلى المتجر'))])), SwitchListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 16), title: const Text('إظهار العلامة المائية'), value: store['showWatermark'] == true, onChanged: (v) => _update(store, {'showWatermark': v}))]));
      })))
    ]),
  );
}

class _AdminPaymentMethodsPage extends ConsumerStatefulWidget {
  const _AdminPaymentMethodsPage();
  @override ConsumerState<_AdminPaymentMethodsPage> createState() => _AdminPaymentMethodsPageState();
}

class _AdminDefaultProductsPage extends ConsumerStatefulWidget { const _AdminDefaultProductsPage(); @override ConsumerState<_AdminDefaultProductsPage> createState()=>_AdminDefaultProductsPageState(); }
class _AdminDefaultProductsPageState extends ConsumerState<_AdminDefaultProductsPage>{List<Map<String,dynamic>> _categories=[],_items=[],_stores=[];bool _loading=true;int _tab=0;
@override void initState(){super.initState();_load();}
Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get('/admin/default-products');final d=r.data['data'];_categories=((d['categories'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();_items=((d['items'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();_stores=((d['stores'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();}catch(_){_notice('تعذر تحميل المنتجات الافتراضية');}if(mounted)setState(()=>_loading=false);}
void _notice(String s){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(s)));}
Future<void> _editCategory([Map<String,dynamic>? row])async{final name=TextEditingController(text:row?['name']?.toString()??'');final desc=TextEditingController(text:row?['description']?.toString()??'');final image=TextEditingController(text:row?['image']?.toString()??'');final order=TextEditingController(text:row?['sortOrder']?.toString()??'0');final v=await showDialog<List<String>>(context:context,builder:(c)=>AlertDialog(title:Text(row==null?'قسم افتراضي جديد':'تعديل القسم'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'الاسم')),TextField(controller:desc,decoration:const InputDecoration(labelText:'الوصف')),ImageUploadField(controller:image,label:'صورة القسم'),TextField(controller:order,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'الترتيب'))])),actions:[TextButton(onPressed:()=>Navigator.pop(c),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,[name.text,desc.text,image.text,order.text]),child:const Text('حفظ'))]));for(final x in [name,desc,image,order]){x.dispose();}if(v==null)return;if(v[0].trim().isEmpty){_notice('اسم القسم مطلوب');return;}try{await ref.read(apiClientProvider).dio.request('/admin/default-products',data:{'entity':'category','name':v[0].trim(),'description':v[1],'image':v[2],'sortOrder':int.tryParse(v[3])??0,if(row!=null)'id':row['id']},options:Options(method:row==null?'POST':'PATCH'));await _load();}catch(_){_notice('تعذر حفظ القسم');}}
Future<void> _editItem([Map<String,dynamic>? row])async{if(_categories.isEmpty){_notice('أضف قسمًا أولًا');return;}final name=TextEditingController(text:row?['name']?.toString()??'');final desc=TextEditingController(text:row?['description']?.toString()??'');final price=TextEditingController(text:row?['price']?.toString()??'');final image=TextEditingController(text:row?['image']?.toString()??'');final sizes=TextEditingController(text:jsonEncode(row?['sizes']??[]));final addons=TextEditingController(text:jsonEncode(row?['addons']??[]));final order=TextEditingController(text:row?['sortOrder']?.toString()??'0');var cat=(row?['categoryId']??_categories.first['id']).toString();var available=row?['isAvailable']!=false;var featured=row?['isFeatured']==true;final v=await showDialog<Map<String,dynamic>>(context:context,builder:(c)=>StatefulBuilder(builder:(c,set)=>AlertDialog(title:Text(row==null?'صنف افتراضي جديد':'تعديل الصنف'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'الاسم')),DropdownButtonFormField<String>(value:cat,decoration:const InputDecoration(labelText:'القسم'),items:_categories.map((x)=>DropdownMenuItem(value:x['id'].toString(),child:Text(x['name']))).toList(),onChanged:(x)=>set(()=>cat=x??cat)),TextField(controller:desc,maxLines:2,decoration:const InputDecoration(labelText:'الوصف')),TextField(controller:price,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'السعر')),ImageUploadField(controller:image,label:'صورة الصنف'),TextField(controller:sizes,maxLines:2,decoration:const InputDecoration(labelText:'الأحجام JSON')),TextField(controller:addons,maxLines:2,decoration:const InputDecoration(labelText:'الإضافات JSON')),TextField(controller:order,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'الترتيب')),SwitchListTile(title:const Text('متاح'),value:available,onChanged:(x)=>set(()=>available=x)),SwitchListTile(title:const Text('مميز'),value:featured,onChanged:(x)=>set(()=>featured=x))])),actions:[TextButton(onPressed:()=>Navigator.pop(c),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,{'name':name.text.trim(),'categoryId':cat,'description':desc.text,'price':num.tryParse(price.text),'image':image.text,'sizes':jsonDecode(sizes.text),'addons':jsonDecode(addons.text),'sortOrder':int.tryParse(order.text)??0,'isAvailable':available,'isFeatured':featured}),child:const Text('حفظ'))])));for(final x in [name,desc,price,image,sizes,addons,order]){x.dispose();}if(v==null)return;if(v['name']==''||v['price']==null){_notice('أدخل الاسم والسعر');return;}try{await ref.read(apiClientProvider).dio.request('/admin/default-products',data:{...v,'entity':'item',if(row!=null)'id':row['id']},options:Options(method:row==null?'POST':'PATCH'));await _load();}catch(_){_notice('تعذر حفظ الصنف. راجع حقول الأحجام والإضافات');}}
Future<void> _delete(Map<String,dynamic> row,String entity)async{final yes=await showDialog<bool>(context:context,builder:(c)=>AlertDialog(title:const Text('تأكيد الحذف'),content:Text('حذف ${row['name']}؟'),actions:[TextButton(onPressed:()=>Navigator.pop(c,false),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,true),child:const Text('حذف'))]));if(yes!=true)return;try{await ref.read(apiClientProvider).dio.delete('/admin/default-products',queryParameters:{'id':row['id'],'entity':entity});await _load();}catch(_){_notice('تعذر الحذف؛ قد توجد أصناف مرتبطة بالقسم');}}
Future<void> _toggle(Map<String,dynamic> row,{required String entity,required String key})async{try{await ref.read(apiClientProvider).dio.patch('/admin/default-products',data:{'id':row['id'],'entity':entity,key:row[key]!=true});await _load();}catch(_){_notice('تعذر تحديث الحالة');}}
@override
Widget build(BuildContext context) => Scaffold(
  appBar: AppBar(
    title: const Text('المنتجات الافتراضية'),
    actions: [
      if (_tab == 0)
        IconButton(
          tooltip: 'مسح قائمة بالذكاء الاصطناعي',
          onPressed: () async {
            final count = await Navigator.push<int>(
              context,
              MaterialPageRoute(
                builder: (_) => const AiMenuScanPage(targetStoreId: 'DEFAULT_STORE'),
              ),
            );
            if (count != null) await _load();
          },
          icon: const Icon(Icons.auto_awesome_outlined),
        ),
      IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
    ],
  ),
  body: Column(
    children: [
      Padding(
        padding: const EdgeInsets.all(8),
        child: SegmentedButton<int>(
          segments: const [
            ButtonSegment(value: 0, label: Text('الأصناف')),
            ButtonSegment(value: 1, label: Text('الأقسام')),
            ButtonSegment(value: 2, label: Text('المتاجر')),
          ],
          selected: {_tab},
          onSelectionChanged: (selection) => setState(() => _tab = selection.first),
        ),
      ),
      Expanded(
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : RefreshIndicator(
                onRefresh: _load,
                child: ListView(
                  padding: const EdgeInsets.all(12),
                  children: switch (_tab) {
                    0 => [
                        for (final item in _items)
                          Card(
                            child: ListTile(
                              title: Text(item['name'] ?? ''),
                              subtitle: Text('${item['category']?['name'] ?? ''} • ${item['price']}'),
                              onTap: () => _editItem(item),
                              trailing: PopupMenuButton<String>(
                                onSelected: (value) {
                                  if (value == 'edit') _editItem(item);
                                  if (value == 'delete') _delete(item, 'item');
                                  if (value == 'toggle') {
                                    _toggle(item, entity: 'item', key: 'isAvailable');
                                  }
                                },
                                itemBuilder: (_) => const [
                                  PopupMenuItem(value: 'edit', child: Text('تعديل')),
                                  PopupMenuItem(value: 'toggle', child: Text('تبديل الإتاحة')),
                                  PopupMenuItem(value: 'delete', child: Text('حذف')),
                                ],
                              ),
                            ),
                          ),
                        if (_items.isEmpty) const Center(child: Text('لا توجد أصناف')),
                      ],
                    1 => [
                        for (final category in _categories)
                          Card(
                            child: ListTile(
                              title: Text(category['name'] ?? ''),
                              subtitle: Text('${category['_count']?['items'] ?? 0} أصناف'),
                              onTap: () => _editCategory(category),
                              trailing: PopupMenuButton<String>(
                                onSelected: (value) {
                                  if (value == 'edit') _editCategory(category);
                                  if (value == 'toggle') {
                                    _toggle(category, entity: 'category', key: 'isActive');
                                  }
                                  if (value == 'delete') _delete(category, 'category');
                                },
                                itemBuilder: (_) => const [
                                  PopupMenuItem(value: 'edit', child: Text('تعديل')),
                                  PopupMenuItem(value: 'toggle', child: Text('تفعيل أو إيقاف')),
                                  PopupMenuItem(value: 'delete', child: Text('حذف')),
                                ],
                              ),
                            ),
                          ),
                        if (_categories.isEmpty) const Center(child: Text('لا توجد أقسام')),
                      ],
                    _ => [
                        for (final store in _stores)
                          Card(
                            child: SwitchListTile(
                              title: Text(store['name'] ?? ''),
                              subtitle: Text(store['subdomain'] ?? ''),
                              value: store['showDefaultProducts'] == true,
                              onChanged: (_) => _toggle(
                                store,
                                entity: 'store',
                                key: 'showDefaultProducts',
                              ),
                            ),
                          ),
                      ],
                  },
                ),
              ),
      ),
    ],
  ),
  floatingActionButton: _tab < 2
      ? FloatingActionButton.extended(
          onPressed: _tab == 0 ? () => _editItem() : () => _editCategory(),
          icon: const Icon(Icons.add),
          label: Text(_tab == 0 ? 'إضافة صنف' : 'إضافة قسم'),
        )
      : null,
);
}

class _AdminPaymentMethodsPageState extends ConsumerState<_AdminPaymentMethodsPage> {
  List<Map<String,dynamic>> _rows=[]; bool _loading=true;
  @override void initState(){super.initState();_load();}
  Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get('/admin/payment-methods');_rows=((r.data['data']['methods'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();}catch(_){_notice('تعذر تحميل طرق الدفع');}if(mounted)setState(()=>_loading=false);}
  void _notice(String s){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(s)));}
  Future<void> _edit([Map<String, dynamic>? row]) async {
    final name = TextEditingController(text: row?['name']?.toString() ?? '');
    final account = TextEditingController(text: row?['accountInfo']?.toString() ?? '');
    final instructions = TextEditingController(text: row?['instructions']?.toString() ?? '');
    final logo = TextEditingController(text: row?['logo']?.toString() ?? '');
    final qr = TextEditingController(text: row?['qrCode']?.toString() ?? '');
    final order = TextEditingController(text: row?['sortOrder']?.toString() ?? '0');
    var active = row?['isActive'] != false;

    final values = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          title: Text(row == null ? 'إضافة طريقة دفع' : 'تعديل طريقة الدفع'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: name, decoration: const InputDecoration(labelText: 'اسم الطريقة')),
                TextField(controller: account, decoration: const InputDecoration(labelText: 'بيانات الحساب')),
                TextField(controller: instructions, maxLines: 3, decoration: const InputDecoration(labelText: 'تعليمات الدفع')),
                ImageUploadField(controller: logo, label: 'شعار وسيلة الدفع'),
                ImageUploadField(controller: qr, label: 'رمز QR'),
                TextField(controller: order, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'الترتيب')),
                SwitchListTile(
                  title: const Text('مفعّلة'),
                  value: active,
                  onChanged: (value) => setDialogState(() => active = value),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('إلغاء')),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, {
                'name': name.text.trim(),
                'accountInfo': account.text.trim(),
                'instructions': instructions.text.trim(),
                'logo': logo.text.trim(),
                'qrCode': qr.text.trim(),
                'sortOrder': int.tryParse(order.text) ?? 0,
                'isActive': active,
              }),
              child: const Text('حفظ'),
            ),
          ],
        ),
      ),
    );

    for (final controller in [name, account, instructions, logo, qr, order]) {
      controller.dispose();
    }
    if (values == null) return;
    if (values['name'] == '' || values['accountInfo'] == '') {
      _notice('اسم الطريقة وبيانات الحساب مطلوبان');
      return;
    }
    try {
      await ref.read(apiClientProvider).dio.request(
        '/admin/payment-methods',
        data: {...values, if (row != null) 'id': row['id']},
        options: Options(method: row == null ? 'POST' : 'PATCH'),
      );
      await _load();
    } catch (_) {
      _notice('تعذر حفظ طريقة الدفع');
    }
  }
  Future<void> _delete(Map<String,dynamic> row)async{final ok=await showDialog<bool>(context:context,builder:(c)=>AlertDialog(title:const Text('حذف طريقة الدفع'),content:Text('حذف ${row['name']}؟'),actions:[TextButton(onPressed:()=>Navigator.pop(c,false),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,true),child:const Text('حذف'))]));if(ok!=true)return;try{await ref.read(apiClientProvider).dio.delete('/admin/payment-methods',queryParameters:{'id':row['id']});await _load();}catch(_){_notice('لا يمكن الحذف إذا كانت الطريقة مرتبطة بطلبات سابقة؛ أوقفها بدلًا من ذلك');}}
  Future<void> _toggle(Map<String,dynamic> row)async{try{await ref.read(apiClientProvider).dio.patch('/admin/payment-methods',data:{'id':row['id'],'isActive':row['isActive']!=true});await _load();}catch(_){_notice('تعذر تحديث الحالة');}}
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('طرق الدفع'),
      actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))],
    ),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: () => _edit(),
      icon: const Icon(Icons.add),
      label: const Text('إضافة طريقة'),
    ),
    body: _loading
        ? const Center(child: CircularProgressIndicator())
        : RefreshIndicator(
            onRefresh: _load,
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: [
                if (_rows.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(child: Text('لا توجد طرق دفع')),
                  ),
                for (final row in _rows)
                  Card(
                    child: ListTile(
                      title: Text(row['name'] ?? ''),
                      subtitle: Text('${row['accountInfo'] ?? ''}\n${row['isActive'] == true ? 'مفعّلة' : 'متوقفة'}'),
                      isThreeLine: true,
                      onTap: () => _edit(row),
                      trailing: Wrap(
                        spacing: 0,
                        children: [
                          Switch(
                            value: row['isActive'] == true,
                            onChanged: (_) => _toggle(row),
                          ),
                          PopupMenuButton<String>(
                            onSelected: (value) => value == 'delete' ? _delete(row) : _edit(row),
                            itemBuilder: (_) => const [
                              PopupMenuItem(value: 'edit', child: Text('تعديل')),
                              PopupMenuItem(value: 'delete', child: Text('حذف')),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
  );
}

class _AdminCreateStorePage extends ConsumerStatefulWidget { const _AdminCreateStorePage(); @override ConsumerState<_AdminCreateStorePage> createState()=>_AdminCreateStorePageState(); }
class _AdminCreateStorePageState extends ConsumerState<_AdminCreateStorePage>{final _form=GlobalKey<FormState>();final _name=TextEditingController(),_owner=TextEditingController(),_email=TextEditingController(),_password=TextEditingController(),_subdomain=TextEditingController(),_phone=TextEditingController(),_whatsapp=TextEditingController(),_address=TextEditingController(),_color=TextEditingController(text:'#000000'),_logo=TextEditingController();bool _busy=false;
@override void dispose(){for(final c in [_name,_owner,_email,_password,_subdomain,_phone,_whatsapp,_address,_color,_logo]){c.dispose();}super.dispose();}
String? _required(String? v){if(v==null||v.trim().isEmpty)return 'هذا الحقل مطلوب';return null;}
Future<void> _save()async{if(!_form.currentState!.validate())return;setState(()=>_busy=true);try{await ref.read(apiClientProvider).dio.post('/admin/store-create',data:{'name':_name.text.trim(),'ownerName':_owner.text.trim(),'email':_email.text.trim(),'password':_password.text,'subdomain':_subdomain.text.trim(),'phone':_phone.text.trim(),'whatsappNumber':_whatsapp.text.trim(),'address':_address.text.trim(),'primaryColor':_color.text.trim(),'logo':_logo.text.trim()});if(mounted){ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تم إنشاء المتجر والحساب')));Navigator.pop(context);}}on DioException catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.response?.data?['error']?.toString()??'تعذر إنشاء المتجر')));}finally{if(mounted)setState(()=>_busy=false);}}
@override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('إنشاء متجر')),body:Form(key:_form,child:ListView(padding:const EdgeInsets.all(16),children:[for(final entry in <(TextEditingController,String,bool)>[(_name,'اسم المتجر',true),(_owner,'اسم المالك',false),(_email,'البريد الإلكتروني',true),(_password,'كلمة المرور المؤقتة (6 أحرف)',true),(_subdomain,'الرابط المختصر',true),(_phone,'الهاتف',false),(_whatsapp,'واتساب',false),(_address,'العنوان',false),(_color,'لون المتجر',false),(_logo,'رابط الشعار',false)])Padding(padding:const EdgeInsets.only(bottom:10),child:entry.$1==_logo?ImageUploadField(controller:entry.$1,label:entry.$2):TextFormField(controller:entry.$1,validator:entry.$3?_required:null,obscureText:entry.$2.startsWith('كلمة المرور'),decoration:InputDecoration(labelText:entry.$2))),const SizedBox(height:8),FilledButton.icon(onPressed:_busy?null:_save,icon:_busy?const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)):const Icon(Icons.add_business),label:const Text('إنشاء المتجر'))])));
}

class _OnboardingPreviewPage extends StatelessWidget { const _OnboardingPreviewPage();
@override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('معاينة التسجيل الأولي')),body:ListView(padding:const EdgeInsets.all(16),children:[Text('رحلة إعداد المتجر داخل التطبيق',style:Theme.of(context).textTheme.titleLarge),const SizedBox(height:8),const Text('معاينة خطوات بدء استخدام المالك على الهاتف.'),for(final s in const [('١','بيانات المتجر','الاسم، الشعار، والرابط المختصر'),('٢','التواصل والموقع','الهاتف، واتساب، والعنوان'),('٣','جاهز للانطلاق','مراجعة المعلومات وفتح لوحة المتجر')])Card(margin:const EdgeInsets.only(top:12),child:ListTile(leading:CircleAvatar(child:Text(s.$1)),title:Text(s.$2),subtitle:Text(s.$3))),const SizedBox(height:12),const Card(child:Padding(padding:EdgeInsets.all(16),child:Text('هذه المعاينة تعرض خطوات التطبيق الحالية. تخصيص حقول رحلة التسجيل التفصيلية يحتاج واجهة الإعداد نفسها في API.')))]));
}
