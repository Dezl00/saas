import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../auth/auth_provider.dart';

class AdminManagementHub extends ConsumerWidget {
  const AdminManagementHub({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => ListView(padding: const EdgeInsets.all(16), children: [
    const Text('إدارة المنصة', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
    const SizedBox(height: 12),
    _AdminTile('المستخدمون', Icons.people_outline, () => _push(context, const _AdminListPage(kind: _AdminKind.users))),
    _AdminTile('الباقات', Icons.workspace_premium_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.plans))),
    _AdminTile('طلبات الدفع', Icons.receipt_long_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.payments))),
    _AdminTile('إشعارات الإدارة', Icons.notifications_outlined, () => _push(context, const _AdminListPage(kind: _AdminKind.notifications))),
    _AdminTile('بحث عن متجر أو مستخدم', Icons.search, () => _push(context, const _AdminSearchPage())),
    _AdminTile('مظهر لوحة الإدارة', Icons.palette_outlined, () => _push(context, const _AdminSettingsPage(appearance: true))),
    _AdminTile('إعدادات المنصة', Icons.settings_outlined, () => _push(context, const _AdminSettingsPage(appearance: false))),
    const Divider(height: 28),
    const Text('صفحات الإدارة على الويب', style: TextStyle(fontWeight: FontWeight.bold)),
    _AdminTile('طرق الدفع', Icons.credit_card_outlined, () => _openWeb(context, '/admin/payment-methods')),
    _AdminTile('المنتجات الافتراضية', Icons.inventory_2_outlined, () => _openWeb(context, '/admin/default-products')),
    _AdminTile('إنشاء متجر', Icons.add_business_outlined, () => _openWeb(context, '/admin/stores/new')),
    _AdminTile('معاينة التسجيل الأولي', Icons.preview_outlined, () => _openWeb(context, '/admin/settings/onboarding-preview')),
    _AdminTile('تسجيل الخروج', Icons.logout, () => ref.read(authProvider.notifier).logout(), danger: true),
  ]);
  void _push(BuildContext c, Widget page) => Navigator.push(c, MaterialPageRoute(builder: (_) => page));
  Future<void> _openWeb(BuildContext context, String path) async { final ok = await launchUrl(Uri.parse('https://almenu.pro$path'), mode: LaunchMode.externalApplication); if (!ok && context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تعذر فتح صفحة الويب'))); }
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
  Future<bool> _confirm(String text)async=>await showDialog<bool>(context:context,builder:(c)=>AlertDialog(title:const Text('تأكيد الإجراء'),content:Text(text),actions:[TextButton(onPressed:()=>Navigator.pop(c,false),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,true),child:const Text('تأكيد'))]))??false;
  Future<void> _paymentAction(Map<String,dynamic> row,String status)async{try{await ref.read(apiClientProvider).dio.patch('/admin/payment-requests',data:{'id':row['id'],'status':status});_notice(status=='APPROVED'?'تم اعتماد الطلب':'تم رفض الطلب');await _load();}catch(e){_notice('تعذر معالجة طلب الدفع');}}
  Future<void> _planEditor([Map<String,dynamic>? row])async{final name=TextEditingController(text:row?['name']?.toString()??'');final price=TextEditingController(text:row?['price']?.toString()??'');final days=TextEditingController(text:row?['durationDays']?.toString()??'30');final description=TextEditingController(text:row?['description']?.toString()??'');final values=await showDialog<List<String>>(context:context,builder:(c)=>AlertDialog(title:Text(row==null?'إضافة باقة':'تعديل الباقة'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'اسم الباقة')),TextField(controller:price,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'السعر')),TextField(controller:days,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'المدة بالأيام')),TextField(controller:description,decoration:const InputDecoration(labelText:'الوصف'))])),actions:[TextButton(onPressed:()=>Navigator.pop(c),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,[name.text,price.text,days.text,description.text]),child:const Text('حفظ'))]));if(values==null)return;try{final data={'name':values[0].trim(),'price':num.tryParse(values[1])??0,'durationDays':int.tryParse(values[2])??30,'description':values[3].trim(),'isActive':row?['isActive']??true,if(row!=null)'id':row['id']};await ref.read(apiClientProvider).dio.request('/admin/plans',data:data,options:Options(method:row==null?'POST':'PATCH'));await _load();}catch(_){_notice('تعذر حفظ الباقة');}finally{name.dispose();price.dispose();days.dispose();description.dispose();}}
  Future<void> _togglePlan(Map<String,dynamic> row)async{try{await ref.read(apiClientProvider).dio.patch('/admin/plans',data:{'id':row['id'],'isActive':row['isActive']!=true});await _load();}catch(_){_notice('تعذر تحديث الباقة');}}
  Future<void> _markRead([String? id])async{try{await ref.read(apiClientProvider).dio.patch('/admin/notifications',data:{if(id!=null)'id':id});await _load();}catch(_){_notice('تعذر تحديث الإشعار');}}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:Text(_title),actions:[if(widget.kind==_AdminKind.plans)IconButton(onPressed:()=>_planEditor(),icon:const Icon(Icons.add)),if(widget.kind==_AdminKind.notifications)IconButton(onPressed:()=>_markRead(),tooltip:'تحديد الكل كمقروء',icon:const Icon(Icons.done_all)),IconButton(onPressed:_load,icon:const Icon(Icons.refresh))]),body:Column(children:[if(widget.kind==_AdminKind.payments)Padding(padding:const EdgeInsets.all(8),child:SegmentedButton<String>(segments:const [ButtonSegment(value:'PENDING',label:Text('معلّقة')),ButtonSegment(value:'APPROVED',label:Text('مقبولة')),ButtonSegment(value:'REJECTED',label:Text('مرفوضة'))],selected:{_paymentStatus},onSelectionChanged:(v){setState(()=>_paymentStatus=v.first);_load();})),Expanded(child:_loading?const Center(child:CircularProgressIndicator()):RefreshIndicator(onRefresh:_load,child:_rows.isEmpty?ListView(children:const [SizedBox(height:180),Center(child:Text('لا توجد بيانات'))]):ListView.builder(padding:const EdgeInsets.all(12),itemCount:_rows.length,itemBuilder:(context,i)=>_buildRow(_rows[i]))))]));
  Widget _buildRow(Map<String,dynamic> row){switch(widget.kind){case _AdminKind.users:return Card(child:ListTile(title:Text(row['name']??''),subtitle:Text('${row['email']??''} • ${row['status']??''}'),trailing:PopupMenuButton<String>(onSelected:(v)=>v=='toggle'?_setUserStatus(row):_deleteUser(row),itemBuilder:(_)=>[const PopupMenuItem(value:'toggle',child:Text('تغيير الحالة')),const PopupMenuItem(value:'delete',child:Text('حذف'))])));case _AdminKind.plans:return Card(child:ListTile(title:Text(row['name']??''),subtitle:Text('${row['price']} • ${row['durationDays']} يوم • ${row['isActive']==true?'مفعّلة':'متوقفة'}'),onTap:()=>_planEditor(row),trailing:Switch(value:row['isActive']==true,onChanged:(_)=>_togglePlan(row))));case _AdminKind.payments:return Card(child:ListTile(title:Text(row['store']?['name']??''),subtitle:Text('${row['plan']?['name']??''} • ${row['amount']} • ${row['status']}'),onTap:()=>_showPayment(row),trailing:row['status']=='PENDING'?PopupMenuButton<String>(onSelected:(v)=>_paymentAction(row,v),itemBuilder:(_)=>[const PopupMenuItem(value:'APPROVED',child:Text('اعتماد')),const PopupMenuItem(value:'REJECTED',child:Text('رفض'))]):null));case _AdminKind.notifications:return Card(child:ListTile(leading:Icon(row['isRead']==true?Icons.notifications_none:Icons.notifications_active,color:row['isRead']==true?null:Theme.of(context).colorScheme.primary),title:Text(row['title']??''),subtitle:Text(row['message']??''),onTap:()async{if(row['isRead']!=true)await _markRead(row['id']);final link=row['link']?.toString();if(link!=null&&link.isNotEmpty){final uri=Uri.tryParse(link);await launchUrl(uri?.hasScheme==true?uri!:Uri.parse('https://almenu.pro$link'),mode:LaunchMode.externalApplication);}}));}}
  Future<void> _showPayment(Map<String,dynamic> row)async{await showDialog<void>(context:context,builder:(c)=>AlertDialog(title:Text('طلب دفع • ${row['store']?['name']??''}'),content:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.start,children:[Text('الباقة: ${row['plan']?['name']??'-'}'),Text('طريقة الدفع: ${row['method']?['name']??'-'}'),Text('المبلغ: ${row['amount']}'),Text('رقم العملية: ${row['transactionId']??'-'}'),TextButton.icon(onPressed:()=>launchUrl(Uri.tryParse(row['receiptImage']?.toString()??'')??Uri(),mode:LaunchMode.externalApplication),icon:const Icon(Icons.image_outlined),label:const Text('فتح الإيصال'))]),actions:[TextButton(onPressed:()=>Navigator.pop(c),child:const Text('إغلاق')),if(row['status']=='PENDING')TextButton(onPressed:(){Navigator.pop(c);_paymentAction(row,'REJECTED');},child:const Text('رفض')),if(row['status']=='PENDING')FilledButton(onPressed:(){Navigator.pop(c);_paymentAction(row,'APPROVED');},child:const Text('اعتماد'))]));}
}

class _AdminSearchPage extends ConsumerStatefulWidget{const _AdminSearchPage();@override ConsumerState<_AdminSearchPage> createState()=>_AdminSearchPageState();}
class _AdminSearchPageState extends ConsumerState<_AdminSearchPage>{final _controller=TextEditingController();List<Map<String,dynamic>> _stores=[],_users=[];bool _loading=false;
@override void dispose(){_controller.dispose();super.dispose();}
Future<void> _search()async{final q=_controller.text.trim();if(q.length<2)return;setState(()=>_loading=true);try{final r=await ref.read(apiClientProvider).dio.get('/admin/search',queryParameters:{'q':q});_stores=((r.data['data']['stores'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();_users=((r.data['data']['users'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر البحث')));}if(mounted)setState(()=>_loading=false);}
@override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('بحث الإدارة')),body:Column(children:[Padding(padding:const EdgeInsets.all(12),child:TextField(controller:_controller,decoration:InputDecoration(labelText:'اسم المتجر أو المستخدم أو البريد',suffixIcon:IconButton(onPressed:_search,icon:const Icon(Icons.search))),onSubmitted:(_)=>_search())),if(_loading)const LinearProgressIndicator(),Expanded(child:ListView(children:[const ListTile(title:Text('المتاجر',style:TextStyle(fontWeight:FontWeight.bold))),for(final s in _stores)ListTile(title:Text(s['name']??''),subtitle:Text('${s['subdomain']??''} • ${s['status']??''}'),trailing:IconButton(icon:const Icon(Icons.login),onPressed:()=>ref.read(authProvider.notifier).impersonateStore(s['id']))),const ListTile(title:Text('المستخدمون',style:TextStyle(fontWeight:FontWeight.bold))),for(final u in _users)ListTile(title:Text(u['name']??''),subtitle:Text('${u['email']??''} • ${u['status']??''}'))]))]));}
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
