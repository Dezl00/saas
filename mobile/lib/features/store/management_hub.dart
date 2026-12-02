import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../auth/auth_provider.dart';

class ManagementHub extends ConsumerStatefulWidget {
  const ManagementHub({super.key, this.admin = false});
  final bool admin;

  @override
  ConsumerState<ManagementHub> createState() => _ManagementHubState();
}

class _ManagementHubState extends ConsumerState<ManagementHub> {
  String? selected;
  List<dynamic> rows = [];
  Map<String, dynamic> data = {};
  bool loading = false;
  String? error;
  final searchController = TextEditingController();

  static const storeTools = [
    _Tool('categories', 'الأقسام', Icons.category_outlined, '/store/categories',
        'categories', 'categories'),
    _Tool('items', 'المنتجات', Icons.restaurant_menu_outlined, '/store/items',
        'items', 'catalog'),
    _Tool('banners', 'البانرات', Icons.image_outlined, '/store/banners',
        'banners', 'banners'),
    _Tool('coupons', 'الكوبونات', Icons.local_offer_outlined, '/store/coupons',
        'coupons', 'coupons'),
    _Tool('branches', 'الفروع', Icons.store_outlined, '/store/branches',
        'branches', 'branches'),
    _Tool('delivery', 'مناطق التوصيل', Icons.delivery_dining_outlined,
        '/store/delivery-areas', 'areas', 'deliveryAreas'),
    _Tool('staff', 'الموظفون والأدوار', Icons.groups_outlined, '/store/staff',
        'accounts', 'staff'),
    _Tool('billing', 'الباقات والمدفوعات', Icons.receipt_long_outlined,
        '/store/billing', 'plans', 'billing'),
    _Tool('settings', 'إعدادات المتجر', Icons.settings_outlined,
        '/store/settings', 'store', 'settings'),
  ];
  static const adminTools = [
    _Tool('users', 'المستخدمون', Icons.people_outline, '/admin/users', 'users',
        null),
    _Tool('stores', 'المتاجر', Icons.store_mall_directory_outlined,
        '/admin/stores', 'stores', null),
    _Tool('plans', 'الباقات', Icons.card_membership_outlined, '/admin/plans',
        'plans', null),
    _Tool('appearance', 'مظهر المنصة', Icons.palette_outlined,
        '/admin/appearance', 'settings', null),
    _Tool('platform', 'إعدادات المنصة', Icons.tune_outlined, '/admin/settings',
        'settings', null),
    _Tool('notifications', 'إشعارات الإدارة', Icons.notifications_outlined,
        '/admin/notifications', 'notifications', null),
    _Tool('search', 'البحث', Icons.search, '/admin/search', 'stores', null),
  ];

  List<_Tool> get tools {
    final all = widget.admin ? adminTools : storeTools;
    if (widget.admin) return all;
    final auth = ref.read(authProvider);
    if (auth.role != 'STAFF') return all;
    return all
        .where((tool) =>
            auth.bootstrap?['user']?['permissions']?[tool.permission]
                ?['view'] ==
            true)
        .toList();
  }

  _Tool? get active => tools.where((tool) => tool.id == selected).firstOrNull;

  Future<void> load() async {
    final tool = active;
    if (tool == null) return;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      if (tool.id == 'users' || tool.id == 'stores') {
        final field = tool.id == 'users' ? 'users' : 'stores';
        final allRows =
            await ref.read(apiClientProvider).pages(tool.path, field);
        setState(() {
          rows = allRows;
          data = {field: allRows};
        });
        return;
      }
      final response = await ref.read(apiClientProvider).dio.get(
            tool.path,
            queryParameters: tool.id == 'search'
                ? {'q': searchController.text.trim()}
                : null,
          );
      final result = Map<String, dynamic>.from(response.data['data']);
      final value = result[tool.key];
      setState(() {
        data = result;
        rows = value is List
            ? value
            : value is Map
                ? [value]
                : [];
      });
    } on DioException catch (exception) {
      setState(() => error = exception.response?.data is Map
          ? exception.response?.data['error']?.toString()
          : 'تعذر تحميل البيانات');
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  List<_Field> fields({bool staffAccount = false}) => switch (selected) {
        'categories' => const [
            _Field('name', 'اسم القسم', true),
            _Field('description', 'الوصف')
          ],
        'items' => const [
            _Field('name', 'اسم المنتج', true),
            _Field('price', 'السعر', true, true),
            _Field('categoryId', 'معرف القسم', true),
            _Field('description', 'الوصف')
          ],
        'banners' => const [
            _Field('image', 'رابط الصورة', true),
            _Field('title', 'العنوان'),
            _Field('link', 'الرابط')
          ],
        'coupons' => const [
            _Field('code', 'رمز الخصم', true),
            _Field('type', 'نوع الخصم: PERCENTAGE أو FIXED'),
            _Field('value', 'قيمة الخصم', true, true)
          ],
        'branches' => const [
            _Field('name', 'اسم الفرع', true),
            _Field('address', 'العنوان'),
            _Field('phone', 'الهاتف')
          ],
        'delivery' => const [
            _Field('name', 'اسم المنطقة', true),
            _Field('deliveryFee', 'رسوم التوصيل', false, true),
            _Field('governorateId', 'معرف المحافظة')
          ],
        'staff' => staffAccount
            ? const [
                _Field('name', 'اسم الموظف', true),
                _Field('username', 'اسم المستخدم', true),
                _Field('password', 'كلمة المرور', true),
                _Field('roleId', 'معرف الدور', true),
              ]
            : const [_Field('name', 'اسم الدور الوظيفي', true)],
        'plans' => const [
            _Field('name', 'اسم الباقة', true),
            _Field('price', 'السعر', true, true),
            _Field('durationDays', 'مدة الباقة بالأيام', true, true)
          ],
        _ => const [],
      };

  Future<void> create([Map? existing, bool staffAccount = false]) async {
    final tool = active;
    if (tool == null) return;
    final definitions = fields(staffAccount: staffAccount);
    final inputs = {
      for (final field in definitions) field.key: TextEditingController()
    };
    for (final field in definitions) {
      inputs[field.key]!.text = (existing?[field.key] ?? '').toString();
    }
    final form = GlobalKey<FormState>();
    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text((existing == null ? 'إضافة ' : 'تعديل ') + tool.title),
        content: Form(
          key: form,
          child: SingleChildScrollView(
              child: Column(
            mainAxisSize: MainAxisSize.min,
            children: definitions
                .map((field) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: TextFormField(
                        controller: inputs[field.key],
                        decoration: InputDecoration(labelText: field.label),
                        keyboardType: field.numeric
                            ? TextInputType.number
                            : TextInputType.text,
                        validator: field.required
                            ? (value) => value == null || value.trim().isEmpty
                                ? 'مطلوب'
                                : null
                            : null,
                      ),
                    ))
                .toList(),
          )),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: const Text('إلغاء')),
          FilledButton(
              onPressed: () {
                if (!form.currentState!.validate()) return;
                final body = <String, dynamic>{};
                for (final field in definitions) {
                  final value = inputs[field.key]!.text.trim();
                  if (value.isNotEmpty)
                    body[field.key] =
                        field.numeric ? num.tryParse(value) ?? value : value;
                }
                if (existing != null) body['id'] = existing['id'];
                Navigator.pop(dialog, body);
              },
              child: const Text('حفظ')),
        ],
      ),
    );
    for (final input in inputs.values) {
      input.dispose();
    }
    if (result == null) return;
    try {
      if (existing == null) {
        if (selected == 'staff')
          result['entity'] = staffAccount ? 'account' : 'role';
        await ref.read(apiClientProvider).dio.post(tool.path, data: result);
      } else {
        await ref.read(apiClientProvider).dio.patch(tool.path, data: result);
      }
      await load();
    } on DioException catch (exception) {
      if (mounted)
        _notify(exception.response?.data is Map
            ? exception.response?.data['error']?.toString() ?? 'تعذر الحفظ'
            : 'تعذر الحفظ');
    }
  }

  Future<void> changeStatus(Map item) async {
    final tool = active;
    if (tool == null || item['id'] == null) return;
    final body = <String, dynamic>{'id': item['id']};
    if (selected == 'users') {
      body['status'] = item['status'] == 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    } else if (selected == 'stores') {
      body['status'] = item['status'] == 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    } else if (selected == 'notifications') {
      body['id'] = item['id'];
    } else if (item['isAvailable'] is bool) {
      body['isAvailable'] = !(item['isAvailable'] as bool);
    } else if (item['isActive'] is bool) {
      body['isActive'] = !(item['isActive'] as bool);
    } else {
      return;
    }
    try {
      await ref.read(apiClientProvider).dio.patch(tool.path, data: body);
      await load();
    } on DioException catch (exception) {
      if (mounted)
        _notify(exception.response?.data is Map
            ? exception.response?.data['error']?.toString() ?? 'تعذر التحديث'
            : 'تعذر التحديث');
    }
  }

  Future<void> remove(Map item) async {
    final tool = active;
    if (tool == null || item['id'] == null) return;
    final yes = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('تأكيد الحذف'),
        content: Text(
            'حذف ' + (item['name'] ?? item['code'] ?? '').toString() + '؟'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(dialog, false),
              child: const Text('إلغاء')),
          FilledButton(
              onPressed: () => Navigator.pop(dialog, true),
              child: const Text('حذف')),
        ],
      ),
    );
    if (yes != true) return;
    try {
      await ref
          .read(apiClientProvider)
          .dio
          .delete(tool.path, queryParameters: {'id': item['id']});
      await load();
    } on DioException catch (exception) {
      if (mounted)
        _notify(exception.response?.data is Map
            ? exception.response?.data['error']?.toString() ?? 'تعذر الحذف'
            : 'تعذر الحذف');
    }
  }

  void _notify(String message) => ScaffoldMessenger.of(context)
      .showSnackBar(SnackBar(content: Text(message)));

  bool _allowed(_Tool tool, String action) {
    if (widget.admin) return true;
    final auth = ref.read(authProvider);
    return auth.role != 'STAFF' ||
        auth.bootstrap?['user']?['permissions']?[tool.permission]?[action] ==
            true;
  }

  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tool = active;
    if (tool == null) {
      return ListView(padding: const EdgeInsets.all(16), children: [
        Text(widget.admin ? 'إدارة المنصة' : 'إدارة المتجر',
            style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 12),
        ...tools.map((item) => Card(
                child: ListTile(
              leading: Icon(item.icon),
              title: Text(item.title),
              trailing: const Icon(Icons.chevron_left),
              onTap: () {
                setState(() {
                  selected = item.id;
                });
                load();
              },
            ))),
      ]);
    }
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        child: Row(children: [
          IconButton(
              onPressed: () => setState(() {
                    selected = null;
                    rows = [];
                    data = {};
                  }),
              icon: const Icon(Icons.arrow_forward)),
          Expanded(
              child: Text(tool.title,
                  style: Theme.of(context).textTheme.titleLarge)),
          IconButton(onPressed: load, icon: const Icon(Icons.refresh)),
          if (fields().isNotEmpty && _allowed(tool, 'create'))
            if (tool.id == 'staff')
              PopupMenuButton<String>(
                icon: const Icon(Icons.add_circle_outline),
                onSelected: (value) => create(null, value == 'account'),
                itemBuilder: (_) => const [
                  PopupMenuItem(value: 'role', child: Text('إضافة دور')),
                  PopupMenuItem(value: 'account', child: Text('إضافة موظف')),
                ],
              )
            else
              IconButton(
                  onPressed: create,
                  icon: const Icon(Icons.add_circle_outline)),
        ]),
      ),
      if (tool.id == 'search')
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: TextField(
            controller: searchController,
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              labelText: 'ابحث عن متجر أو مستخدم',
              suffixIcon:
                  IconButton(onPressed: load, icon: const Icon(Icons.search)),
            ),
            onSubmitted: (_) => load(),
          ),
        ),
      if (loading) const LinearProgressIndicator(),
      if (error != null)
        Padding(
            padding: const EdgeInsets.all(16),
            child: Text(error!, textAlign: TextAlign.center)),
      Expanded(
          child: _special(tool) ??
              (rows.isEmpty && !loading
                  ? const Center(child: Text('لا توجد بيانات'))
                  : ListView.separated(
                      padding: const EdgeInsets.all(12),
                      itemCount: rows.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 8),
                      itemBuilder: (_, index) =>
                          _item(tool, rows[index] as Map),
                    ))),
    ]);
  }

  Widget? _special(_Tool tool) {
    if (tool.id == 'billing') {
      final requests = data['paymentRequests'] as List? ?? [];
      return ListView(children: [
        if (data['subscription'] != null)
          ListTile(
              title: const Text('الباقة الحالية'),
              subtitle: Text(
                  (data['subscription']['plan']?['name'] ?? '').toString() +
                      ' • ' +
                      data['subscription']['status'].toString())),
        ...rows.map((plan) => Card(
            child: ListTile(
                title: Text(plan['name'] ?? ''),
                subtitle: Text(plan['price'].toString() +
                    ' • ' +
                    plan['durationDays'].toString() +
                    ' يوم')))),
        const ListTile(title: Text('طلبات الدفع')),
        ...requests.map((request) => ListTile(
            title: Text(request['plan']?['name'] ?? ''),
            subtitle: Text(request['amount'].toString() +
                ' • ' +
                request['status'].toString()))),
      ]);
    }
    if (tool.id == 'delivery' && data['governorates'] is List) {
      return ListView(children: [
        ...(data['governorates'] as List).map((area) => ListTile(
            title: Text('المحافظة • ' + (area['name'] ?? '').toString()))),
        ...rows.map((area) => _item(tool, area as Map)),
      ]);
    }
    if (tool.id == 'staff' && data['roles'] is List) {
      return ListView(children: [
        const ListTile(title: Text('الأدوار الوظيفية')),
        ...(data['roles'] as List)
            .map((role) => ListTile(title: Text(role['name'] ?? ''))),
        const Divider(),
        const ListTile(title: Text('حسابات الموظفين')),
        ...rows.map((staff) => _item(tool, staff as Map)),
      ]);
    }
    if (tool.id == 'search') {
      final stores = data['stores'] as List? ?? [];
      final users = data['users'] as List? ?? [];
      return ListView(children: [
        const ListTile(title: Text('المتاجر')),
        ...stores.map((entry) => _item(tool, entry as Map)),
        const ListTile(title: Text('المستخدمون')),
        ...users.map((entry) => _item(tool, entry as Map)),
      ]);
    }
    if (['settings', 'appearance', 'platform'].contains(tool.id)) {
      final value = tool.id == 'settings'
          ? data['store']
          : tool.id == 'appearance'
              ? data['setting']
              : data['settings'];
      if (value is Map) {
        return ListView(
            children: value.entries.map((entry) {
          final mutable = tool.id == 'settings' || tool.id == 'platform';
          if (!mutable) {
            return ListTile(
                title: Text(entry.key),
                subtitle: Text((entry.value ?? '—').toString()));
          }
          if (entry.value is bool) {
            return SwitchListTile(
              title: Text(entry.key),
              value: entry.value as bool,
              onChanged: (value) async {
                try {
                  final key = tool.id == 'settings'
                      ? '/store/settings'
                      : '/admin/settings';
                  await ref
                      .read(apiClientProvider)
                      .dio
                      .patch(key, data: {entry.key: value});
                  await load();
                } on DioException catch (exception) {
                  if (mounted)
                    _notify(exception.response?.data is Map
                        ? exception.response?.data['error']?.toString() ??
                            'تعذر التحديث'
                        : 'تعذر التحديث');
                }
              },
            );
          }
          return ListTile(
            title: Text(entry.key),
            subtitle: Text((entry.value ?? '—').toString()),
            trailing: const Icon(Icons.edit_outlined),
            onTap: () => _editSetting(tool, entry.key, entry.value),
          );
        }).toList());
      }
    }
    return null;
  }

  Future<void> _editSetting(_Tool tool, String key, dynamic value) async {
    final input = TextEditingController(text: (value ?? '').toString());
    final text = await showDialog<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text('تعديل ' + key),
        content: TextField(
            controller: input, decoration: InputDecoration(labelText: key)),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: const Text('إلغاء')),
          FilledButton(
              onPressed: () => Navigator.pop(dialog, input.text.trim()),
              child: const Text('حفظ')),
        ],
      ),
    );
    input.dispose();
    if (text == null) return;
    final route = tool.id == 'settings'
        ? '/store/settings'
        : tool.id == 'appearance'
            ? '/admin/appearance'
            : '/admin/settings';
    final setting = tool.id == 'appearance'
        ? Map<String, dynamic>.from(data['setting'] ?? {})
        : <String, dynamic>{};
    if (tool.id == 'appearance') setting[key] = text;
    final body = tool.id == 'appearance'
        ? {
            'dashboardTheme': setting['dashboardTheme'] ?? 'blue',
            'dashboardFont': setting['dashboardFont'] ?? 'cairo',
            'dashboardCustomColor': setting['dashboardCustomColor'],
          }
        : {key: num.tryParse(text) ?? text};
    try {
      await ref.read(apiClientProvider).dio.patch(route, data: body);
      await load();
    } on DioException catch (exception) {
      if (mounted)
        _notify(exception.response?.data is Map
            ? exception.response?.data['error']?.toString() ?? 'تعذر التحديث'
            : 'تعذر التحديث');
    }
  }

  Widget _item(_Tool tool, Map item) {
    final title = item['name'] ??
        item['title'] ??
        item['code'] ??
        item['email'] ??
        item['id'] ??
        '';
    final status = item['status'] ??
        (item['isActive'] == true
            ? 'مفعل'
            : item['isActive'] == false
                ? 'متوقف'
                : '');
    final detail = [status, item['price'], item['deliveryFee']]
        .where((value) => value != null && value != '')
        .join(' • ');
    return Card(
        child: ListTile(
      title: Text(title.toString()),
      subtitle: detail.isEmpty ? null : Text(detail),
      trailing: PopupMenuButton<String>(
        onSelected: (action) {
          if (action == 'status') changeStatus(item);
          if (action == 'delete') remove(item);
          if (action == 'edit') create(item);
          if (action == 'enter')
            ref
                .read(authProvider.notifier)
                .impersonateStore(item['id'].toString());
        },
        itemBuilder: (_) => [
          if (_allowed(tool, 'update') &&
              (item['status'] != null ||
                  item['isActive'] is bool ||
                  item['isAvailable'] is bool))
            const PopupMenuItem(value: 'status', child: Text('تغيير الحالة')),
          if (tool.id == 'notifications' && item['isRead'] == false)
            const PopupMenuItem(value: 'status', child: Text('تحديد كمقروء')),
          if (!widget.admin &&
              fields().isNotEmpty &&
              item['id'] != null &&
              _allowed(tool, 'update'))
            const PopupMenuItem(value: 'edit', child: Text('تعديل')),
          if (tool.id == 'stores')
            const PopupMenuItem(value: 'enter', child: Text('فتح المتجر')),
          if (!widget.admin && item['id'] != null && _allowed(tool, 'delete'))
            const PopupMenuItem(value: 'delete', child: Text('حذف')),
        ],
      ),
    ));
  }
}

class _Tool {
  const _Tool(
      this.id, this.title, this.icon, this.path, this.key, this.permission);
  final String id, title, path, key;
  final IconData icon;
  final String? permission;
}

class _Field {
  const _Field(this.key, this.label,
      [this.required = false, this.numeric = false]);
  final String key, label;
  final bool required, numeric;
}
