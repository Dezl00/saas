import 'dart:convert';
import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../auth/auth_provider.dart';
import '../../core/network/api_client.dart';
import '../../core/network/image_upload.dart';
import '../../core/widgets/image_upload_field.dart';
import 'ai_menu_scan_page.dart';
import 'store_tools_pages.dart';

enum _FieldKind { text, number, multiline, boolean, select, json }

class _FieldSpec {
  final String key;
  final String label;
  final _FieldKind kind;
  final List<Map<String, String>> options;
  const _FieldSpec(this.key, this.label,
      {this.kind = _FieldKind.text, this.options = const []});
}

class _ResourceSpec {
  final String title;
  final String path;
  final String listKey;
  final String module;
  final List<_FieldSpec> fields;
  final String titleKey;
  const _ResourceSpec(this.title, this.path, this.listKey, this.module,
      this.fields,
      {this.titleKey = 'name'});
}

const _category = _ResourceSpec('الأقسام', '/store/categories', 'categories',
    'categories', [
  _FieldSpec('name', 'اسم القسم'),
  _FieldSpec('description', 'الوصف', kind: _FieldKind.multiline),
  _FieldSpec('image', 'رابط الصورة'),
  _FieldSpec('sortOrder', 'الترتيب', kind: _FieldKind.number),
  _FieldSpec('isActive', 'مفعّل', kind: _FieldKind.boolean),
]);
const _items = _ResourceSpec('المنتجات', '/store/items', 'items', 'catalog', [
  _FieldSpec('name', 'اسم المنتج'),
  _FieldSpec('description', 'الوصف', kind: _FieldKind.multiline),
  _FieldSpec('price', 'السعر', kind: _FieldKind.number),
  _FieldSpec('categoryId', 'القسم', kind: _FieldKind.select),
  _FieldSpec('image', 'رابط الصورة'),
  _FieldSpec('isAvailable', 'متاح للبيع', kind: _FieldKind.boolean),
  _FieldSpec('isFeatured', 'منتج مميز', kind: _FieldKind.boolean),
  _FieldSpec('sortOrder', 'الترتيب', kind: _FieldKind.number),
  _FieldSpec('sizes', 'الأحجام (JSON)', kind: _FieldKind.json),
  _FieldSpec('addons', 'الإضافات (JSON)', kind: _FieldKind.json),
]);
const _banners = _ResourceSpec('البانرات', '/store/banners', 'banners', 'banners', [
  _FieldSpec('title', 'العنوان'),
  _FieldSpec('image', 'رابط الصورة'),
  _FieldSpec('link', 'الرابط'),
  _FieldSpec('sortOrder', 'الترتيب', kind: _FieldKind.number),
  _FieldSpec('isActive', 'مفعّل', kind: _FieldKind.boolean),
]);
const _coupons = _ResourceSpec('كوبونات الخصم', '/store/coupons', 'coupons',
    'coupons', [
  _FieldSpec('code', 'الكود'),
  _FieldSpec('type', 'نوع الخصم', kind: _FieldKind.select, options: [
    {'id': 'PERCENTAGE', 'name': 'نسبة مئوية'},
    {'id': 'FIXED', 'name': 'مبلغ ثابت'},
  ]),
  _FieldSpec('value', 'قيمة الخصم', kind: _FieldKind.number),
  _FieldSpec('minOrder', 'الحد الأدنى للطلب', kind: _FieldKind.number),
  _FieldSpec('maxDiscount', 'أقصى خصم', kind: _FieldKind.number),
  _FieldSpec('usageLimit', 'حد الاستخدام', kind: _FieldKind.number),
  _FieldSpec('expiresAt', 'تاريخ الانتهاء (ISO)'),
  _FieldSpec('isActive', 'مفعّل', kind: _FieldKind.boolean),
], titleKey: 'code');
const _branches = _ResourceSpec('الفروع', '/store/branches', 'branches',
    'branches', [
  _FieldSpec('name', 'اسم الفرع'),
  _FieldSpec('address', 'العنوان', kind: _FieldKind.multiline),
  _FieldSpec('phone', 'الهاتف'),
  _FieldSpec('whatsappNumber', 'واتساب'),
  _FieldSpec('mapUrl', 'رابط الخريطة'),
  _FieldSpec('workingHours', 'مواعيد العمل'),
  _FieldSpec('isActive', 'مفعّل', kind: _FieldKind.boolean),
]);

class StoreManagementHub extends ConsumerWidget {
  const StoreManagementHub({super.key});

  bool _can(WidgetRef ref, String module, String action) {
    final auth = ref.read(authProvider);
    return auth.role != 'STAFF' ||
        auth.bootstrap?['user']?['permissions']?[module]?[action] == true;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final resources = <_ResourceSpec>[
      if (_can(ref, 'categories', 'view')) _category,
      if (_can(ref, 'catalog', 'view')) _items,
      if (_can(ref, 'banners', 'view')) _banners,
      if (_can(ref, 'coupons', 'view')) _coupons,
      if (_can(ref, 'branches', 'view')) _branches,
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('إدارة المتجر', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        for (final spec in resources)
          _HubTile(icon: _iconFor(spec.module), title: spec.title, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _StoreResourcePage(spec: spec, canCreate: _can(ref, spec.module, 'create'), canUpdate: _can(ref, spec.module, 'update'), canDelete: _can(ref, spec.module, 'delete'))))),
        if (_can(ref, 'deliveryAreas', 'view'))
          _HubTile(icon: Icons.map_outlined, title: 'مناطق التوصيل', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _DeliveryAreasPage(canCreate: _can(ref, 'deliveryAreas', 'create'), canUpdate: _can(ref, 'deliveryAreas', 'update'), canDelete: _can(ref, 'deliveryAreas', 'delete'))))),
        if (_can(ref, 'staff', 'view'))
          _HubTile(icon: Icons.groups_outlined, title: 'الموظفون والصلاحيات', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _StaffPage(canCreate: _can(ref, 'staff', 'create'), canUpdate: _can(ref, 'staff', 'update'), canDelete: _can(ref, 'staff', 'delete'))))),
        if (_can(ref, 'billing', 'view'))
          _HubTile(icon: Icons.credit_card_outlined, title: 'الاشتراك والفوترة', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const _BillingPage()))),
        if (_can(ref, 'settings', 'view'))
          _HubTile(icon: Icons.storefront_outlined, title: 'إعدادات المتجر', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const _StoreSettingsPage()))),
        if (_can(ref, 'pushNotifications', 'view'))
          _HubTile(icon: Icons.notifications_active_outlined, title: 'الإشعارات وسجل الحملات', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StorePushCampaignsPage()))),
        if (_can(ref, 'settings', 'view'))
          _HubTile(icon: Icons.language_outlined, title: 'النطاقات الخاصة', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StoreDomainsPage()))),
        Card(margin: const EdgeInsets.only(top: 16), child: ListTile(leading: const Icon(Icons.logout, color: Colors.red), title: const Text('تسجيل الخروج', style: TextStyle(color: Colors.red)), onTap: () => ref.read(authProvider.notifier).logout())),
      ],
    );
  }

  IconData _iconFor(String module) => switch (module) {
        'categories' => Icons.folder_outlined,
        'catalog' => Icons.restaurant_menu_outlined,
        'banners' => Icons.view_carousel_outlined,
        'coupons' => Icons.percent_outlined,
        _ => Icons.store_outlined,
      };
}

class _HubTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final VoidCallback onTap;
  const _HubTile({required this.icon, required this.title, required this.onTap});
  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 8),
        child: ListTile(leading: Icon(icon), title: Text(title), trailing: const Icon(Icons.chevron_left), onTap: onTap),
      );
}

class _StoreResourcePage extends ConsumerStatefulWidget {
  final _ResourceSpec spec;
  final bool canCreate, canUpdate, canDelete;
  const _StoreResourcePage({required this.spec, required this.canCreate, required this.canUpdate, required this.canDelete});
  @override
  ConsumerState<_StoreResourcePage> createState() => _StoreResourcePageState();
}

class _StoreResourcePageState extends ConsumerState<_StoreResourcePage> {
  List<Map<String, dynamic>> _rows = [];
  List<Map<String, dynamic>> _categories = [];
  bool _loading = true;
  String? _error;
  final Set<String> _selectedIds = {};
  bool _selectionMode = false;
  bool _bulkBusy = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final api = ref.read(apiClientProvider).dio;
      final response = await api.get(widget.spec.path);
      final data = Map<String, dynamic>.from(response.data['data']);
      final raw = data[widget.spec.listKey] as List? ?? const [];
      _rows = raw.map((e) => Map<String, dynamic>.from(e as Map)).toList();
      if (widget.spec == _items) {
        try {
          final categoriesResponse = await api.get('/store/categories');
          _categories = ((categoriesResponse.data['data']['categories'] as List?) ?? const []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        } on DioException { _categories = []; }
      }
    } on DioException catch (e) { _error = e.response?.data is Map ? e.response?.data['error']?.toString() : 'تعذر تحميل البيانات'; }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _edit([Map<String, dynamic>? row]) async {
    final initial = Map<String, dynamic>.from(row ?? {});
    if (widget.spec == _items && _categories.isNotEmpty && initial['categoryId'] == null) initial['categoryId'] = _categories.first['id'];
    final values = await showDialog<Map<String, dynamic>>(context: context, builder: (_) => _ResourceEditor(spec: widget.spec, initial: initial, categories: _categories, api: ref.read(apiClientProvider)));
    if (values == null) return;
    try {
      final body = {...values, if (row != null) 'id': row['id']};
      final result = await ref.read(apiClientProvider).dio.request(widget.spec.path, data: body, options: Options(method: row == null ? 'POST' : 'PATCH'));
      if (mounted) { _notice(result.data['data']?['message']?.toString() ?? 'تم الحفظ'); await _load(); }
    } on DioException catch (e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر الحفظ' : 'تعذر الحفظ'); }
  }

  Future<void> _delete(Map<String, dynamic> row) async {
    if (await _confirm('حذف ${row[widget.spec.titleKey] ?? 'هذا العنصر'}؟') != true) return;
    try { await ref.read(apiClientProvider).dio.delete(widget.spec.path, queryParameters: {'id': row['id']}); await _load(); }
    on DioException catch (e) { _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر الحذف' : 'تعذر الحذف'); }
  }

  Future<void> _moveCategory(int index, int delta) async {
    final target = index + delta;
    if (target < 0 || target >= _rows.length) return;
    final reordered = [..._rows];
    final category = reordered.removeAt(index);
    reordered.insert(target, category);
    setState(() => _rows = reordered);
    try {
      await ref.read(apiClientProvider).dio.post('/store/categories/reorder', data: {
        'orderedIds': reordered.map((row) => row['id'].toString()).toList(),
      });
    } on DioException catch (e) {
      _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر حفظ الترتيب' : 'تعذر حفظ الترتيب');
      await _load();
    }
  }

  Future<void> _bulkAction(String action) async {
    final ids = _selectedIds.toList();
    if (ids.isEmpty || _bulkBusy) return;
    Map<String, dynamic> body = {'ids': ids};
    if (action == 'delete') {
      if (await _confirm('حذف ${ids.length} صنفًا نهائيًا؟') != true) return;
      body['action'] = 'delete';
    } else if (action == 'category') {
      if (_categories.isEmpty) return _notice('أضف قسمًا أولًا');
      var categoryId = _categories.first['id'].toString();
      final selectedCategory = await showDialog<String>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('نقل الأصناف إلى قسم'),
          content: DropdownButtonFormField<String>(
            initialValue: categoryId,
            items: _categories.map((category) => DropdownMenuItem(
              value: category['id'].toString(),
              child: Text(category['name'].toString()),
            )).toList(),
            onChanged: (value) => categoryId = value ?? categoryId,
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
            FilledButton(onPressed: () => Navigator.pop(context, categoryId), child: const Text('نقل')),
          ],
        ),
      );
      if (selectedCategory == null) return;
      body.addAll({'action': 'category', 'categoryId': selectedCategory});
    } else {
      body.addAll({'action': 'availability', 'isAvailable': action == 'available'});
    }
    setState(() => _bulkBusy = true);
    try {
      final response = await ref.read(apiClientProvider).dio.post('/store/items/bulk', data: body);
      _notice('تم تحديث ${response.data['data']?['count'] ?? ids.length} صنف');
      _selectedIds.clear();
      setState(() => _selectionMode = false);
      await _load();
    } on DioException catch (e) {
      _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تنفيذ الإجراء' : 'تعذر تنفيذ الإجراء');
    } finally {
      if (mounted) setState(() => _bulkBusy = false);
    }
  }

  Future<void> _exportMenu() async {
    try {
      final response = await ref.read(apiClientProvider).dio.get(
        '/store/menu-export',
        options: Options(responseType: ResponseType.bytes),
      );
      final bytes = response.data is Uint8List ? response.data as Uint8List : Uint8List.fromList(List<int>.from(response.data));
      final uri = await FilePicker.saveFile(
        fileName: 'menu_${DateTime.now().millisecondsSinceEpoch}.xlsx',
        bytes: bytes,
      );
      if (uri != null) _notice('تم حفظ ملف المنيو');
    } on DioException catch (e) {
      _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر التصدير' : 'تعذر تصدير المنيو');
    } catch (_) {
      _notice('تعذر حفظ ملف المنيو');
    }
  }

  Future<void> _importMenu() async {
    try {
      final result = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: const ['xlsx'],
        withData: true,
      );
      final file = result?.files.single;
      if (file == null) return;
      final bytes = file.bytes;
      if (bytes == null) throw StateError('تعذر قراءة الملف المختار');
      final form = FormData.fromMap({
        'file': MultipartFile.fromBytes(bytes, filename: file.name),
      });
      final previewResponse = await ref.read(apiClientProvider).dio.post(
        '/store/menu-import/preview',
        data: form,
        options: Options(contentType: 'multipart/form-data'),
      );
      final data = Map<String, dynamic>.from(previewResponse.data['data']);
      final products = ((data['products'] as List?) ?? []).map((item) => Map<String, dynamic>.from(item as Map)).toList();
      final categories = ((data['categories'] as List?) ?? []).map((item) => Map<String, dynamic>.from(item as Map)).toList();
      if (!mounted) return;
      final selected = await showDialog<List<Map<String, dynamic>>>(
        context: context,
        builder: (context) => StatefulBuilder(
          builder: (context, setDialogState) => AlertDialog(
            title: Text('معاينة الاستيراد • ${products.length} صنف'),
            content: SizedBox(
              width: 520,
              child: products.isEmpty
                  ? const Text('لم يتم العثور على أصناف صالحة')
                  : ListView(
                      shrinkWrap: true,
                      children: [
                        if ((data['duplicateCount'] as num? ?? 0) > 0)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Text('أصناف مكررة: ${data['duplicateCount']}، وهي غير محددة افتراضيًا.'),
                          ),
                        for (final product in products)
                          Card(
                            child: Column(
                              children: [
                                CheckboxListTile(
                                  value: product['selected'] == true,
                                  title: Text(product['name']?.toString() ?? ''),
                                  subtitle: Text('${product['price']} • ${product['categoryName'] ?? 'بدون قسم'}${product['isDuplicate'] == true ? ' • مكرر' : ''}'),
                                  onChanged: (value) => setDialogState(() => product['selected'] = value == true),
                                ),
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                  child: DropdownButtonFormField<String>(
                                    initialValue: categories.any((category) => category['id'] == product['categoryId']) ? product['categoryId']?.toString() : null,
                                    decoration: const InputDecoration(labelText: 'القسم'),
                                    items: categories.map((category) => DropdownMenuItem(
                                      value: category['id'].toString(),
                                      child: Text(category['name'].toString()),
                                    )).toList(),
                                    onChanged: (value) => setDialogState(() => product['categoryId'] = value ?? ''),
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
              FilledButton(
                onPressed: products.any((product) => product['selected'] == true && (product['categoryId']?.toString().isNotEmpty != true))
                    ? null
                    : () => Navigator.pop(context, products.where((product) => product['selected'] == true).toList()),
                child: const Text('استيراد المحدد'),
              ),
            ],
          ),
        ),
      );
      if (selected == null || selected.isEmpty) return;
      final response = await ref.read(apiClientProvider).dio.post('/store/menu-import/confirm', data: {'products': selected});
      _notice('تم استيراد ${response.data['data']?['count'] ?? 0} صنف');
      await _load();
    } on DioException catch (e) {
      _notice(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر استيراد الملف' : 'تعذر استيراد الملف');
    } catch (_) {
      _notice('تعذر قراءة ملف Excel');
    }
  }

  Future<bool?> _confirm(String text) => showDialog<bool>(context: context, builder: (context) => AlertDialog(title: const Text('تأكيد'), content: Text(text), actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('إلغاء')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('تأكيد'))]));
  void _notice(String text) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text))); }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Text(_selectionMode ? 'تم تحديد ${_selectedIds.length} صنف' : widget.spec.title),
          actions: [
            if (widget.spec == _items && _selectionMode) ...[
              IconButton(
                tooltip: 'تحديد الكل',
                onPressed: () => setState(() => _selectedIds.addAll(_rows.map((row) => row['id'].toString()))),
                icon: const Icon(Icons.select_all),
              ),
              PopupMenuButton<String>(
                enabled: !_bulkBusy,
                onSelected: _bulkAction,
                itemBuilder: (_) => [
                  if (widget.canUpdate) const PopupMenuItem(value: 'available', child: Text('تفعيل المحدد')),
                  if (widget.canUpdate) const PopupMenuItem(value: 'unavailable', child: Text('إيقاف المحدد')),
                  if (widget.canUpdate) const PopupMenuItem(value: 'category', child: Text('نقل إلى قسم')),
                  if (widget.canDelete) const PopupMenuItem(value: 'delete', child: Text('حذف المحدد')),
                ],
              ),
              IconButton(
                tooltip: 'إلغاء التحديد',
                onPressed: () => setState(() { _selectionMode = false; _selectedIds.clear(); }),
                icon: const Icon(Icons.close),
              ),
            ] else if (widget.spec == _items) ...[
              IconButton(
                tooltip: 'استيراد Excel',
                onPressed: widget.canCreate ? _importMenu : null,
                icon: const Icon(Icons.upload_file_outlined),
              ),
              IconButton(tooltip: 'تصدير Excel', onPressed: _exportMenu, icon: const Icon(Icons.download_outlined)),
              IconButton(
                tooltip: 'تحديد أصناف',
                onPressed: widget.canUpdate || widget.canDelete ? () => setState(() => _selectionMode = true) : null,
                icon: const Icon(Icons.checklist_rounded),
              ),
              IconButton(
                tooltip: 'مسح قائمة بالذكاء الاصطناعي',
                onPressed: widget.canCreate ? () async {
                  final count = await Navigator.push<int>(context, MaterialPageRoute(builder: (_) => const AiMenuScanPage()));
                  if (count != null) await _load();
                } : null,
                icon: const Icon(Icons.auto_awesome_outlined),
              ),
            ],
            IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
          ],
        ),
        floatingActionButton: widget.canCreate ? FloatingActionButton.extended(onPressed: () => _edit(), icon: const Icon(Icons.add), label: const Text('إضافة')) : null,
        body: _loading ? const Center(child: CircularProgressIndicator()) : _error != null ? Center(child: Text(_error!)) : RefreshIndicator(onRefresh: _load, child: _rows.isEmpty ? ListView(children: const [SizedBox(height: 180), Center(child: Text('لا توجد بيانات'))]) : ListView.builder(padding: const EdgeInsets.all(12), itemCount: _rows.length, itemBuilder: (_, i) {
          final row = _rows[i];
          final title = row[widget.spec.titleKey]?.toString() ?? '(بدون اسم)';
          final subtitle = [if (row['price'] != null) 'السعر: ${row['price']}', if (row['deliveryFee'] != null) 'رسوم التوصيل: ${row['deliveryFee']}', if (row['isActive'] != null) (row['isActive'] == true ? 'مفعّل' : 'متوقف')].join(' • ');
          final rowId = row['id'].toString();
          if (widget.spec == _category) {
            return Card(child: ListTile(
              title: Text(title),
              subtitle: subtitle.isEmpty ? null : Text(subtitle),
              leading: const Icon(Icons.drag_indicator),
              onTap: widget.canUpdate ? () => _edit(row) : null,
              trailing: Wrap(spacing: 0, children: [
                IconButton(tooltip: 'تحريك لأعلى', onPressed: widget.canUpdate && i > 0 ? () => _moveCategory(i, -1) : null, icon: const Icon(Icons.keyboard_arrow_up)),
                IconButton(tooltip: 'تحريك لأسفل', onPressed: widget.canUpdate && i < _rows.length - 1 ? () => _moveCategory(i, 1) : null, icon: const Icon(Icons.keyboard_arrow_down)),
                PopupMenuButton<String>(onSelected: (value) { if (value == 'edit') _edit(row); if (value == 'delete') _delete(row); }, itemBuilder: (_) => [if (widget.canUpdate) const PopupMenuItem(value: 'edit', child: Text('تعديل')), if (widget.canDelete) const PopupMenuItem(value: 'delete', child: Text('حذف'))]),
              ]),
            ));
          }
          return Card(child: ListTile(
            title: Text(title),
            subtitle: subtitle.isEmpty ? null : Text(subtitle),
            leading: _selectionMode
                ? Checkbox(value: _selectedIds.contains(rowId), onChanged: (value) => setState(() { if (value == true) { _selectedIds.add(rowId); } else { _selectedIds.remove(rowId); } }))
                : row['isAvailable'] is bool
                    ? Icon(row['isAvailable'] == true ? Icons.check_circle : Icons.pause_circle_outline, color: row['isAvailable'] == true ? Colors.green : null)
                    : null,
            onTap: _selectionMode
                ? () => setState(() { if (!_selectedIds.add(rowId)) _selectedIds.remove(rowId); })
                : widget.canUpdate ? () => _edit(row) : null,
            trailing: _selectionMode ? null : PopupMenuButton<String>(onSelected: (value) { if (value == 'edit') _edit(row); if (value == 'delete') _delete(row); }, itemBuilder: (_) => [if (widget.canUpdate) const PopupMenuItem(value: 'edit', child: Text('تعديل')), if (widget.canDelete) const PopupMenuItem(value: 'delete', child: Text('حذف'))]),
          ));
        })),
      );
}

class _ResourceEditor extends StatefulWidget {
  final _ResourceSpec spec;
  final Map<String, dynamic> initial;
  final List<Map<String, dynamic>> categories;
  final ApiClient api;
  const _ResourceEditor({required this.spec, required this.initial, required this.categories, required this.api});
  @override
  State<_ResourceEditor> createState() => _ResourceEditorState();
}

class _ResourceEditorState extends State<_ResourceEditor> {
  bool _uploading = false;
  bool _generating = false;
  late final Map<String, TextEditingController> _controllers = {for (final f in widget.spec.fields.where((f) => f.kind != _FieldKind.boolean && f.kind != _FieldKind.select)) f.key: TextEditingController(text: widget.initial[f.key] == null ? '' : (f.kind == _FieldKind.json && widget.initial[f.key] is! String ? jsonEncode(widget.initial[f.key]) : widget.initial[f.key].toString()))};
  late final Map<String, bool> _booleans = {for (final f in widget.spec.fields.where((f) => f.kind == _FieldKind.boolean)) f.key: widget.initial.containsKey(f.key) ? widget.initial[f.key] == true : (f.key == 'isActive' || f.key == 'isAvailable')};
  late final Map<String, String?> _selects = {for (final f in widget.spec.fields.where((f) => f.kind == _FieldKind.select)) f.key: widget.initial[f.key]?.toString()};

  @override
  void dispose() { for (final c in _controllers.values) { c.dispose(); } super.dispose(); }
  Future<void> _pickImage(TextEditingController controller) async {
    setState(() => _uploading = true);
    try {
      final url = await ImageUploadService(widget.api).pickAndUpload();
      if (url != null && mounted) setState(() => controller.text = url);
    } on DioException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر رفع الصورة' : 'تعذر رفع الصورة')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تعذر اختيار الصورة')));
    } finally { if (mounted) setState(() => _uploading = false); }
  }
  Future<void> _generateItemImage() async {
    final id = widget.initial['id']?.toString();
    if (id == null || _generating) return;
    setState(() => _generating = true);
    try {
      final response = await widget.api.dio.post('/store/items/$id/generate-image');
      final image = response.data['data']?['image']?.toString();
      if (image != null && mounted) {
        setState(() => _controllers['image']?.text = image);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم توليد صورة الصنف')));
      }
    } on DioException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر توليد الصورة' : 'تعذر توليد الصورة')));
    } finally {
      if (mounted) setState(() => _generating = false);
    }
  }
  @override
  Widget build(BuildContext context) => AlertDialog(
        title: Text(widget.initial['id'] == null ? 'إضافة ${widget.spec.title}' : 'تعديل ${widget.spec.title}'),
        content: SizedBox(width: 480, child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [for (final field in widget.spec.fields) if (field.kind == _FieldKind.boolean) SwitchListTile(contentPadding: EdgeInsets.zero, title: Text(field.label), value: _booleans[field.key] ?? false, onChanged: (value) => setState(() => _booleans[field.key] = value)) else if (field.kind == _FieldKind.select) DropdownButtonFormField<String>(value: _selects[field.key], decoration: InputDecoration(labelText: field.label), items: (field.key == 'categoryId' ? widget.categories.map((c) => {'id': c['id'].toString(), 'name': c['name'].toString()}).toList() : field.options).map((o) => DropdownMenuItem(value: o['id'], child: Text(o['name'] ?? o['id'] ?? ''))).toList(), onChanged: (v) => setState(() => _selects[field.key] = v)) else Padding(padding: const EdgeInsets.only(bottom: 10), child: TextField(controller: _controllers[field.key], keyboardType: field.kind == _FieldKind.number ? const TextInputType.numberWithOptions(decimal: true) : TextInputType.text, maxLines: field.kind == _FieldKind.multiline || field.kind == _FieldKind.json ? 4 : 1, decoration: InputDecoration(labelText: field.label, hintText: field.kind == _FieldKind.json ? '[{"name":"كبير","price":10}]' : null, suffixIcon: field.key == 'image' && widget.spec == _items ? Row(mainAxisSize: MainAxisSize.min, children: [IconButton(onPressed: _uploading ? null : () => _pickImage(_controllers[field.key]!), tooltip: 'اختيار صورة ورفعها', icon: _uploading ? const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)) : const Icon(Icons.photo_library_outlined)), if (widget.initial['id'] != null) IconButton(onPressed: _generating ? null : _generateItemImage, tooltip: 'توليد صورة بالذكاء الاصطناعي', icon: _generating ? const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)) : const Icon(Icons.auto_awesome_outlined))]) : ['image','logo','qrCode'].contains(field.key) ? IconButton(onPressed: _uploading ? null : () => _pickImage(_controllers[field.key]!), tooltip: 'اختيار صورة ورفعها', icon: _uploading ? const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)) : const Icon(Icons.photo_library_outlined)) : null))) ]))),
        actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')), FilledButton(onPressed: () { final values = <String, dynamic>{}; try { for (final f in widget.spec.fields) { if (f.kind == _FieldKind.boolean) { values[f.key] = _booleans[f.key] ?? false; } else if (f.kind == _FieldKind.select) { if (_selects[f.key] != null) values[f.key] = _selects[f.key]; } else { final text = _controllers[f.key]!.text.trim(); if (text.isNotEmpty) values[f.key] = f.kind == _FieldKind.number ? num.tryParse(text) : f.kind == _FieldKind.json ? jsonDecode(text) : text; } } Navigator.pop(context, values); } on FormatException { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('صيغة JSON غير صحيحة'))); } }, child: const Text('حفظ'))],
      );
}

class _DeliveryAreasPage extends ConsumerStatefulWidget {
  final bool canCreate, canUpdate, canDelete;
  const _DeliveryAreasPage({required this.canCreate, required this.canUpdate, required this.canDelete});
  @override
  ConsumerState<_DeliveryAreasPage> createState() => _DeliveryAreasPageState();
}
class _DeliveryAreasPageState extends ConsumerState<_DeliveryAreasPage> {
  List<Map<String, dynamic>> _areas = [], _governorates = [];
  bool _loading = true;
  @override
  void initState() { super.initState(); _load(); }
  Future<void> _load() async { try { final r = await ref.read(apiClientProvider).dio.get('/store/delivery-areas'); final d = r.data['data']; _areas = ((d['areas'] as List?) ?? []).map((e) => Map<String,dynamic>.from(e)).toList(); _governorates = ((d['governorates'] as List?) ?? []).map((e) => Map<String,dynamic>.from(e)).toList(); } catch (_) {} if (mounted) setState(() => _loading = false); }
  Future<void> _edit([Map<String,dynamic>? row]) async {
    final spec = _ResourceSpec('منطقة توصيل', '/store/delivery-areas', 'areas', 'deliveryAreas', [
      const _FieldSpec('name','اسم المنطقة'), const _FieldSpec('deliveryFee','رسوم التوصيل',kind:_FieldKind.number),
      _FieldSpec('governorateId','المحافظة',kind:_FieldKind.select,options:_governorates.map((g)=>{'id':g['id'].toString(),'name':g['name'].toString()}).toList()), const _FieldSpec('isActive','مفعّلة',kind:_FieldKind.boolean)
    ]);
    final v = await showDialog<Map<String,dynamic>>(context: context,builder:(_)=>_ResourceEditor(spec:spec,initial:row??{},categories:[],api:ref.read(apiClientProvider))); if(v==null)return;
    try { await ref.read(apiClientProvider).dio.request('/store/delivery-areas',data:{...v,if(row!=null)'id':row['id']},options:Options(method:row==null?'POST':'PATCH')); await _load(); } catch (_) { _notice('تعذر حفظ منطقة التوصيل'); }
  }
  Future<void> _editGovernorate([Map<String,dynamic>? row]) async {
    final spec = _ResourceSpec('محافظة', '/store/delivery-areas', 'governorates', 'deliveryAreas', [
      const _FieldSpec('name','اسم المحافظة'), const _FieldSpec('whatsappNumber','واتساب'),
      const _FieldSpec('uniformFee','رسوم موحدة (اتركها فارغة لاستخدام رسوم المدينة)',kind:_FieldKind.number),
      const _FieldSpec('sortOrder','الترتيب',kind:_FieldKind.number), const _FieldSpec('isActive','مفعّلة',kind:_FieldKind.boolean),
    ]);
    final values = await showDialog<Map<String,dynamic>>(context:context,builder:(_)=>_ResourceEditor(spec:spec,initial:row??{},categories:[],api:ref.read(apiClientProvider)));
    if(values==null)return;
    try { await ref.read(apiClientProvider).dio.request('/store/delivery-areas',data:{...values,'entity':'governorate',if(row!=null)'id':row['id']},options:Options(method:row==null?'POST':'PATCH')); await _load(); }
    catch(_){_notice('تعذر حفظ المحافظة');}
  }
  Future<void> _toggleGovernorate(Map<String,dynamic> row) async {
    try { await ref.read(apiClientProvider).dio.patch('/store/delivery-areas',data:{'id':row['id'],'entity':'governorate','isActive':row['isActive']!=true}); await _load(); }
    catch(_){_notice('تعذر تغيير حالة المحافظة');}
  }
  Future<void> _deleteGovernorate(Map<String,dynamic> row) async {
    try { await ref.read(apiClientProvider).dio.delete('/store/delivery-areas',queryParameters:{'id':row['id'],'entity':'governorate'}); await _load(); }
    catch(_){_notice('تعذر حذف المحافظة');}
  }
  Future<void> _notice(String t) async { if(mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(t))); }
  String _governorateName(dynamic id) { for(final g in _governorates) { if(g['id']==id) return g['name']?.toString()??''; } return 'بدون محافظة'; }
  Future<void> _delete(Map<String,dynamic> row) async { try { await ref.read(apiClientProvider).dio.delete('/store/delivery-areas',queryParameters:{'id':row['id']}); await _load(); } catch(_){_notice('تعذر حذف المنطقة');} }
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('مناطق التوصيل'),actions:[if(widget.canCreate)IconButton(tooltip:'إضافة محافظة',onPressed:()=>_editGovernorate(),icon:const Icon(Icons.add_location_alt_outlined))]),floatingActionButton:widget.canCreate?FloatingActionButton.extended(onPressed:()=>_edit(),icon:const Icon(Icons.add),label:const Text('إضافة منطقة')):null,body:_loading?const Center(child:CircularProgressIndicator()):RefreshIndicator(onRefresh:_load,child:ListView(padding:const EdgeInsets.all(12),children:[const Padding(padding:EdgeInsets.all(8),child:Text('المحافظات',style:TextStyle(fontWeight:FontWeight.bold))),for(final g in _governorates) Card(child:ListTile(leading:const Icon(Icons.location_city),title:Text(g['name']??''),subtitle:Text('${g['uniformFee']??'رسوم حسب المنطقة'}${g['whatsappNumber']==null?'':' • ${g['whatsappNumber']}'}'),onTap:widget.canUpdate?()=>_editGovernorate(g):null,trailing:widget.canUpdate?Switch(value:g['isActive']==true,onChanged:(_)=>_toggleGovernorate(g)):widget.canDelete?IconButton(icon:const Icon(Icons.delete_outline),onPressed:()=>_deleteGovernorate(g)):null)),const Padding(padding:EdgeInsets.all(8),child:Text('المدن ومناطق التوصيل',style:TextStyle(fontWeight:FontWeight.bold))),for(final a in _areas) Card(child:ListTile(title:Text(a['name']??''),subtitle:Text('${a['deliveryFee']} • ${_governorateName(a['governorateId'])}'),onTap:widget.canUpdate?()=>_edit(a):null,trailing:widget.canDelete?IconButton(icon:const Icon(Icons.delete_outline),onPressed:()=>_delete(a)):null))])));
}

class _StaffPage extends ConsumerStatefulWidget {
  final bool canCreate, canUpdate, canDelete;
  const _StaffPage({required this.canCreate,required this.canUpdate,required this.canDelete});
  @override ConsumerState<_StaffPage> createState()=>_StaffPageState();
}
class _StaffPageState extends ConsumerState<_StaffPage>{
  List<Map<String,dynamic>> _accounts=[],_roles=[]; bool _loading=true; bool _rolesTab=false;
  static const _modules=<String,String>{'dashboard':'الرئيسية','catalog':'المنتجات','categories':'الأقسام','orders':'الطلبات','banners':'البانرات','coupons':'الكوبونات','pushNotifications':'الإشعارات','branches':'الفروع','deliveryAreas':'مناطق التوصيل','settings':'الإعدادات','appearance':'المظهر','billing':'الفوترة','staff':'الفريق'};
  static const _actions=['view','create','update','delete'];
  @override void initState(){super.initState();_load();}
  Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get('/store/staff');final d=r.data['data'];_accounts=((d['accounts'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();_roles=((d['roles'] as List?)??[]).map((e)=>Map<String,dynamic>.from(e)).toList();}catch(_){}if(mounted)setState(()=>_loading=false);}
  Future<void> _createAccount() async { final name=TextEditingController(),user=TextEditingController(),pass=TextEditingController(); String? role=_roles.isEmpty?null:_roles.first['id']?.toString(); final result=await showDialog<Map<String,dynamic>>(context:context,builder:(ctx)=>StatefulBuilder(builder:(ctx,set)=>AlertDialog(title:const Text('إضافة موظف'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'الاسم')),TextField(controller:user,decoration:const InputDecoration(labelText:'اسم المستخدم')),TextField(controller:pass,decoration:const InputDecoration(labelText:'كلمة المرور (6 أحرف على الأقل)')),DropdownButtonFormField<String>(value:role,decoration:const InputDecoration(labelText:'الدور'),items:_roles.map((r)=>DropdownMenuItem(value:r['id'].toString(),child:Text(r['name']))).toList(),onChanged:(v)=>set(()=>role=v))])),actions:[TextButton(onPressed:()=>Navigator.pop(ctx),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(ctx,{'name':name.text.trim(),'username':user.text.trim(),'password':pass.text,'roleId':role}),child:const Text('حفظ'))]))); name.dispose();user.dispose();pass.dispose();if(result==null)return;try{await ref.read(apiClientProvider).dio.post('/store/staff',data:result);await _load();}catch(_){_notice('تعذر إضافة الموظف أو تحقق من بياناته');}}
  Future<void> _editRole([Map<String,dynamic>? role]) async { final name=TextEditingController(text:role?['name']?.toString()??''); final raw=role?['permissions']; final perms=<String,Map<String,bool>>{}; for(final m in _modules.keys){final p=raw is Map?raw[m]:null;perms[m]={for(final a in _actions)a:(p is Map && p[a]==true)};} final ok=await showDialog<bool>(context:context,builder:(ctx)=>StatefulBuilder(builder:(ctx,set)=>AlertDialog(title:Text(role==null?'إضافة دور':'تعديل الصلاحيات'),content:SizedBox(width:500,child:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.start,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'اسم الدور')),for(final m in _modules.entries) Card(child:ExpansionTile(title:Text(m.value),children:[Wrap(children:[for(final a in _actions) if(m.key!='dashboard'||a=='view') SizedBox(width:140,child:CheckboxListTile(dense:true,contentPadding:EdgeInsets.zero,title:Text(_actionLabel(a),style:const TextStyle(fontSize:12)),value:perms[m.key]![a],onChanged:(v)=>set(()=>perms[m.key]![a]=v??false)))] )]))]))),actions:[TextButton(onPressed:()=>Navigator.pop(ctx,false),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(ctx,true),child:const Text('حفظ'))]))); if(ok!=true)return;try{final data={'entity':'role','name':name.text.trim(),'permissions':perms,if(role!=null)'id':role['id']}; if(role==null){await ref.read(apiClientProvider).dio.post('/store/staff',data:data);}else{await ref.read(apiClientProvider).dio.patch('/store/staff',data:data);}await _load();}catch(_){_notice('تعذر حفظ الدور');}finally{name.dispose();}}
  String _actionLabel(String a)=>switch(a){'view'=>'عرض','create'=>'إضافة','update'=>'تعديل','delete'=>'حذف',_=>a};
  void _notice(String t){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(t)));}
  Future<void> _toggle(Map<String,dynamic> account)async{try{await ref.read(apiClientProvider).dio.patch('/store/staff',data:{'id':account['id'],'isActive':account['isActive']!=true});await _load();}catch(_){_notice('تعذر تحديث الموظف');}}
  Future<void> _editAccount(Map<String,dynamic> account)async{final name=TextEditingController(text:account['name']?.toString()??'');final password=TextEditingController();String? roleId=account['roleId']?.toString();final values=await showDialog<Map<String,dynamic>>(context:context,builder:(ctx)=>StatefulBuilder(builder:(ctx,set)=>AlertDialog(title:const Text('تعديل حساب الموظف'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[TextField(controller:name,decoration:const InputDecoration(labelText:'الاسم')),DropdownButtonFormField<String>(value:roleId,decoration:const InputDecoration(labelText:'الدور'),items:_roles.map((r)=>DropdownMenuItem(value:r['id'].toString(),child:Text(r['name']))).toList(),onChanged:(v)=>set(()=>roleId=v)),TextField(controller:password,decoration:const InputDecoration(labelText:'كلمة مرور جديدة (اختياري)'))])),actions:[TextButton(onPressed:()=>Navigator.pop(ctx),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(ctx,{'name':name.text.trim(),'roleId':roleId,'password':password.text}),child:const Text('حفظ'))])));name.dispose();password.dispose();if(values==null)return;try{await ref.read(apiClientProvider).dio.patch('/store/staff',data:{'id':account['id'],...values});await _load();}catch(_){_notice('تعذر تعديل حساب الموظف');}}
  Future<void> _deleteAccount(Map<String,dynamic> account)async{try{await ref.read(apiClientProvider).dio.delete('/store/staff',queryParameters:{'id':account['id']});await _load();}catch(_){_notice('تعذر حذف حساب الموظف');}}
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('الموظفون والصلاحيات'),
      actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))],
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(48),
        child: Row(
          children: [
            Expanded(
              child: TextButton(
                onPressed: () => setState(() => _rolesTab = false),
                child: const Text('الموظفون'),
              ),
            ),
            Expanded(
              child: TextButton(
                onPressed: () => setState(() => _rolesTab = true),
                child: const Text('الأدوار والصلاحيات'),
              ),
            ),
          ],
        ),
      ),
    ),
    floatingActionButton: widget.canCreate
        ? FloatingActionButton.extended(
            onPressed: _rolesTab ? () => _editRole() : _createAccount,
            icon: const Icon(Icons.add),
            label: Text(_rolesTab ? 'إضافة دور' : 'إضافة موظف'),
          )
        : null,
    body: _loading
        ? const Center(child: CircularProgressIndicator())
        : RefreshIndicator(
            onRefresh: _load,
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: _rolesTab
                  ? [
                      for (final role in _roles)
                        Card(
                          child: ListTile(
                            title: Text(role['name'] ?? ''),
                            subtitle: Text('الصلاحيات المفعلة: ${_permissionCount(role['permissions'])}'),
                            onTap: widget.canUpdate ? () => _editRole(role) : null,
                            trailing: widget.canDelete
                                ? IconButton(
                                    icon: const Icon(Icons.delete_outline),
                                    onPressed: () => _deleteRole(role),
                                  )
                                : null,
                          ),
                        ),
                    ]
                  : [
                      for (final account in _accounts)
                        Card(
                          child: ListTile(
                            title: Text(account['name'] ?? ''),
                            subtitle: Text('@${account['username'] ?? ''} • ${account['role']?['name'] ?? ''}'),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Switch(
                                  value: account['isActive'] == true,
                                  onChanged: widget.canUpdate ? (_) => _toggle(account) : null,
                                ),
                                if (widget.canUpdate || widget.canDelete)
                                  PopupMenuButton<String>(
                                    onSelected: (value) {
                                      if (value == 'edit') _editAccount(account);
                                      if (value == 'delete') _deleteAccount(account);
                                    },
                                    itemBuilder: (_) => [
                                      if (widget.canUpdate)
                                        const PopupMenuItem(value: 'edit', child: Text('تعديل')),
                                      if (widget.canDelete)
                                        const PopupMenuItem(value: 'delete', child: Text('حذف')),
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
  int _permissionCount(dynamic p){if(p is! Map)return 0;var n=0;for(final v in p.values){if(v is Map)n+=v.values.where((x)=>x==true).length;}return n;}
  Future<void> _deleteRole(Map<String,dynamic> r)async{try{await ref.read(apiClientProvider).dio.delete('/store/staff',queryParameters:{'id':r['id'],'entity':'role'});await _load();}catch(_){_notice('تعذر حذف الدور (قد يكون مرتبطًا بموظفين)');}}
}

class _BillingPage extends ConsumerStatefulWidget { const _BillingPage(); @override ConsumerState<_BillingPage> createState()=>_BillingPageState(); }
class _BillingPageState extends ConsumerState<_BillingPage>{Map<String,dynamic>? _data;bool _loading=true;
 @override void initState(){super.initState();_load();}
 Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get('/store/billing');_data=Map<String,dynamic>.from(r.data['data']);}catch(_){}if(mounted)setState(()=>_loading=false);}
 Future<void> _request(Map<String,dynamic> plan)async{final methods=(_data?['paymentMethods'] as List? ??[]).map((e)=>Map<String,dynamic>.from(e)).toList();if(methods.isEmpty){_notice('لا توجد طرق دفع متاحة');return;}String? method=methods.first['id']?.toString();final receipt=TextEditingController(),transaction=TextEditingController();final values=await showDialog<Map<String,dynamic>>(context:context,builder:(ctx)=>StatefulBuilder(builder:(ctx,set)=>AlertDialog(title:Text('طلب باقة ${plan['name']}'),content:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,children:[DropdownButtonFormField<String>(value:method,decoration:const InputDecoration(labelText:'طريقة الدفع'),items:methods.map((m)=>DropdownMenuItem(value:m['id'].toString(),child:Text(m['name']))).toList(),onChanged:(v)=>set(()=>method=v)),ImageUploadField(controller:receipt,label:'إيصال الدفع'),TextField(controller:transaction,decoration:const InputDecoration(labelText:'رقم العملية (اختياري)'))])),actions:[TextButton(onPressed:()=>Navigator.pop(ctx),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(ctx,{'methodId':method,'receiptImage':receipt.text.trim(),'transactionId':transaction.text.trim()}),child:const Text('إرسال'))])));receipt.dispose();transaction.dispose();if(values==null)return;try{await ref.read(apiClientProvider).dio.post('/store/billing',data:{...values,'planId':plan['id']});_notice('تم إرسال طلب الدفع للمراجعة');await _load();}catch(_){_notice('تعذر إرسال طلب الدفع. أضف إيصال الدفع');}}
 void _notice(String t){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(t)));}
 @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('الاشتراك والفوترة'),actions:[IconButton(onPressed:_load,icon:const Icon(Icons.refresh))]),body:_loading?const Center(child:CircularProgressIndicator()):RefreshIndicator(onRefresh:_load,child:ListView(padding:const EdgeInsets.all(12),children:[if(_data?['subscription']!=null)Card(child:ListTile(title:Text('الباقة الحالية: ${_data!['subscription']['plan']?['name']??'-'}'),subtitle:Text('الحالة: ${_data!['subscription']['status']}'))),const Padding(padding:EdgeInsets.all(8),child:Text('الباقات المتاحة',style:TextStyle(fontWeight:FontWeight.bold))),for(final p in (_data?['plans'] as List? ??[]))Card(child:ListTile(title:Text(p['name']??''),subtitle:Text('${p['price']} • ${p['durationDays']} يوم'),trailing:TextButton(onPressed:()=>_request(Map<String,dynamic>.from(p)),child:const Text('اختيار')))),const Padding(padding:EdgeInsets.all(8),child:Text('طلبات الدفع السابقة',style:TextStyle(fontWeight:FontWeight.bold))),for(final r in (_data?['paymentRequests'] as List? ??[]))ListTile(title:Text(r['plan']?['name']??''),subtitle:Text('${r['amount']} • ${r['status']}'))])));
}

class _StoreSettingsPage extends ConsumerStatefulWidget{const _StoreSettingsPage();@override ConsumerState<_StoreSettingsPage> createState()=>_StoreSettingsPageState();}
class _StoreSettingsPageState extends ConsumerState<_StoreSettingsPage>{Map<String,dynamic>? _store;bool _loading=true;final _text=<String,TextEditingController>{};final _bools=<String,bool>{};static const _labels={'name':'اسم المتجر','description':'الوصف','logo':'شعار المتجر','favicon':'أيقونة المتصفح','phone':'الهاتف','address':'العنوان','whatsappNumber':'واتساب','governorateLabel':'اسم المحافظة','subdomain':'الرابط المختصر','primaryColor':'اللون الرئيسي','currency':'العملة','fontFamily':'الخط','theme':'قالب الواجهة','facebookUrl':'رابط فيسبوك','instagramUrl':'رابط إنستغرام','twitterUrl':'رابط تويتر / X','tiktokUrl':'رابط تيك توك','snapchatUrl':'رابط سناب شات','landingHeroTitle':'عنوان صفحة الهبوط','landingHeroDescription':'وصف صفحة الهبوط','landingHeroImage':'رابط صورة صفحة الهبوط','landingHeroOverlayOpacity':'شفافية الصورة (0-100)','mapLatitude':'خط العرض','mapLongitude':'خط الطول','customCopyrightName':'اسم حقوق النشر','customCopyrightUrl':'رابط حقوق النشر'};static const _toggles={'enableWhatsappOrders':'تفعيل طلب واتساب','enablePushPopup':'نافذة الإشعارات','showBanners':'عرض البانرات','showHero':'عرض الواجهة الرئيسية','showDefaultProducts':'عرض المنتجات الافتراضية','hideProductDescription':'إخفاء وصف المنتج','hideProductAddButton':'إخفاء زر الإضافة','showFloatingIcons':'الأيقونات العائمة','showFacebook':'إظهار فيسبوك','showInstagram':'إظهار إنستغرام','showTwitter':'إظهار تويتر / X','showTiktok':'إظهار تيك توك','showSnapchat':'إظهار سناب شات','enableLandingPage':'تفعيل صفحة الهبوط','showWatermark':'إظهار العلامة المائية','enableCustomCopyright':'تخصيص حقوق النشر'};
 @override void initState(){super.initState();_load();}
 Future<void> _load()async{try{final r=await ref.read(apiClientProvider).dio.get('/store/settings');_store=Map<String,dynamic>.from(r.data['data']['store']);for(final k in _labels.keys){_text[k]?.dispose();_text[k]=TextEditingController(text:_store?[k]?.toString()??'');}for(final k in _toggles.keys){_bools[k]=_store?[k]==true;}}catch(_){}if(mounted)setState(()=>_loading=false);}
 @override void dispose(){for(final c in _text.values)c.dispose();super.dispose();}
 Future<void> _pickSettingImage(String key)async{try{final url=await ImageUploadService(ref.read(apiClientProvider)).pickAndUpload();if(url!=null&&mounted)setState(()=>_text[key]!.text=url);}on DioException catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.response?.data is Map?e.response?.data['error']?.toString()??'تعذر رفع الصورة':'تعذر رفع الصورة')));}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر اختيار الصورة')));}}
 Future<void> _save()async{try{final data=<String,dynamic>{for(final k in _labels.keys)k:_text[k]!.text.trim(),..._bools};data['landingHeroOverlayOpacity']=int.tryParse(_text['landingHeroOverlayOpacity']!.text.trim())??50;await ref.read(apiClientProvider).dio.patch('/store/settings',data:data);if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تم حفظ الإعدادات')));}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر حفظ الإعدادات')));}}
 Future<void> _resetOrders()async{final confirm=TextEditingController();final accepted=await showDialog<bool?>(context:context,builder:(c)=>AlertDialog(title:const Text('حذف جميع الطلبات'),content:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.start,children:[const Text('سيتم حذف كل طلبات المتجر نهائيًا. اكتب DELETE للتأكيد.'),const SizedBox(height:12),TextField(controller:confirm,decoration:const InputDecoration(labelText:'تأكيد الحذف'))]),actions:[TextButton(onPressed:()=>Navigator.pop(c,null),child:const Text('إلغاء')),FilledButton(onPressed:()=>Navigator.pop(c,confirm.text=='DELETE'),child:const Text('حذف الطلبات'))]));confirm.dispose();if(accepted==null)return;if(accepted!=true){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('اكتب DELETE كما هو لتأكيد العملية')));return;}try{final r=await ref.read(apiClientProvider).dio.delete('/store/reset-orders',data:{'confirm':'DELETE_ALL_ORDERS'});if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text('تم حذف ${r.data['data']['deletedCount']} طلب')));}catch(_){if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('تعذر حذف الطلبات')));}}
 @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('إعدادات المتجر'),actions:[IconButton(onPressed:_save,icon:const Icon(Icons.save_outlined))]),body:_loading?const Center(child:CircularProgressIndicator()):ListView(padding:const EdgeInsets.all(16),children:[for(final e in _labels.entries)Padding(padding:const EdgeInsets.only(bottom:10),child:TextField(controller:_text[e.key],decoration:InputDecoration(labelText:e.value,suffixIcon:['logo','favicon','landingHeroImage'].contains(e.key)?IconButton(tooltip:'اختيار صورة ورفعها',onPressed:()=>_pickSettingImage(e.key),icon:const Icon(Icons.photo_library_outlined)):null))),for(final e in _toggles.entries)SwitchListTile(contentPadding:EdgeInsets.zero,title:Text(e.value),value:_bools[e.key]??false,onChanged:(v)=>setState(()=>_bools[e.key]=v)),FilledButton.icon(onPressed:_save,icon:const Icon(Icons.save),label:const Text('حفظ التعديلات')),const SizedBox(height:20),const Divider(),const ListTile(contentPadding:EdgeInsets.zero,title:Text('إجراءات متقدمة'),subtitle:Text('حذف البيانات عملية لا يمكن التراجع عنها.')),OutlinedButton.icon(onPressed:_resetOrders,icon:const Icon(Icons.delete_forever_outlined),label:const Text('حذف جميع الطلبات'),style:OutlinedButton.styleFrom(foregroundColor:Theme.of(context).colorScheme.error))]));
}
