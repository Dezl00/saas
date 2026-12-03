import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/network/image_upload.dart';
import '../auth/auth_provider.dart';

class AiMenuScanPage extends ConsumerStatefulWidget {
  final String? targetStoreId;
  const AiMenuScanPage({super.key, this.targetStoreId});
  @override ConsumerState<AiMenuScanPage> createState() => _AiMenuScanPageState();
}

class _AiMenuScanPageState extends ConsumerState<AiMenuScanPage> {
  XFile? _image;
  Map<String, dynamic>? _menu;
  bool _scanning = false, _importing = false;
  String? _error;

  Future<void> _pick() async {
    try {
      final image = await ImageUploadService(ref.read(apiClientProvider)).pickImage();
      if (image != null && mounted) setState(() { _image = image; _menu = null; _error = null; });
    } catch (_) { if (mounted) setState(() => _error = 'تعذر فتح معرض الصور'); }
  }

  Future<void> _scan() async {
    final image = _image; if (image == null) return;
    setState(() { _scanning = true; _error = null; });
    try {
      final form = FormData.fromMap({'image': MultipartFile.fromBytes(await image.readAsBytes(), filename: image.name)});
      final response = await ref.read(apiClientProvider).dio.post('/menu/ai-scan', data: form, options: Options(contentType: 'multipart/form-data', receiveTimeout: const Duration(seconds: 75)));
      final raw = Map<String, dynamic>.from(response.data['data']['menu']);
      final categories = (raw['categories'] as List? ?? []).map((c) {
        final category = Map<String, dynamic>.from(c as Map);
        category['items'] = ((category['items'] as List?) ?? []).map((i) => {...Map<String, dynamic>.from(i as Map), 'selected': true}).toList();
        return category;
      }).toList();
      if (mounted) setState(() => _menu = {'categories': categories});
    } on DioException catch (e) {
      if (mounted) setState(() => _error = e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر تحليل القائمة' : 'تعذر تحليل القائمة');
    } catch (_) { if (mounted) setState(() => _error = 'تعذر قراءة نتيجة التحليل'); }
    finally { if (mounted) setState(() => _scanning = false); }
  }

  Future<void> _import() async {
    final menu = _menu; if (menu == null) return;
    setState(() { _importing = true; _error = null; });
    try {
      final response = await ref.read(apiClientProvider).dio.post('/menu/ai-scan', data: {...menu, if (widget.targetStoreId != null) 'targetStoreId': widget.targetStoreId});
      final count = response.data['data']['addedCount'] ?? 0;
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تم استيراد $count صنف')));
      Navigator.pop(context, count);
    } on DioException catch (e) {
      if (mounted) setState(() => _error = e.response?.data is Map ? e.response?.data['error']?.toString() ?? 'تعذر استيراد الأصناف' : 'تعذر استيراد الأصناف');
    } finally { if (mounted) setState(() => _importing = false); }
  }

  int get _selectedCount => (_menu?['categories'] as List? ?? []).fold<int>(0, (sum, category) => sum + ((category['items'] as List? ?? []).where((i) => i['selected'] == true).length));

  @override
  Widget build(BuildContext context) {
    final categories = _menu?['categories'] as List? ?? [];
    return Scaffold(
      appBar: AppBar(title: const Text('مسح قائمة الطعام بالذكاء الاصطناعي')),
      bottomNavigationBar: _menu == null ? null : SafeArea(child: Padding(padding: const EdgeInsets.all(16), child: FilledButton.icon(onPressed: _importing || _selectedCount == 0 ? null : _import, icon: _importing ? const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)) : const Icon(Icons.playlist_add_check_rounded), label: Text(_importing ? 'جارٍ الاستيراد…' : 'استيراد $_selectedCount صنف')))),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('صوّر المنيو أو اختر صورة واضحة', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 6),
          const Text('سيقرأ التطبيق أسماء الأقسام والأصناف والأسعار والأحجام. راجع النتيجة قبل الإضافة.'),
          if (_image != null) ...[const SizedBox(height: 14), ClipRRect(borderRadius: BorderRadius.circular(14), child: Image.file(File(_image!.path), height: 220, fit: BoxFit.contain))],
          const SizedBox(height: 12),
          Wrap(spacing: 8, children: [OutlinedButton.icon(onPressed: _scanning ? null : _pick, icon: const Icon(Icons.photo_library_outlined), label: Text(_image == null ? 'اختيار صورة' : 'تغيير الصورة')), if (_image != null) FilledButton.icon(onPressed: _scanning ? null : _scan, icon: _scanning ? const SizedBox(width:16,height:16,child:CircularProgressIndicator(strokeWidth:2)) : const Icon(Icons.auto_awesome), label: Text(_scanning ? 'جارٍ التحليل…' : 'تحليل القائمة'))]),
        ]))),
        if (_error != null) Card(color: Theme.of(context).colorScheme.errorContainer, child: Padding(padding: const EdgeInsets.all(12), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.onErrorContainer)))),
        if (_menu != null) ...[
          Padding(padding: const EdgeInsets.symmetric(vertical: 12), child: Text('الأصناف المستخرجة', style: Theme.of(context).textTheme.titleLarge)),
          for (final category in categories) Card(child: ExpansionTile(title: Text(category['name']?.toString() ?? 'قسم'), subtitle: Text('${(category['items'] as List? ?? []).length} أصناف'), children: [for (final item in category['items'] as List? ?? []) CheckboxListTile(value: item['selected'] == true, title: Text(item['name']?.toString() ?? ''), subtitle: Text('${item['price'] ?? 0}${item['description'] == null ? '' : ' • ${item['description']}'}'), secondary: Text('${(item['sizes'] as List? ?? []).length} أحجام'), onChanged: (v) => setState(() => item['selected'] = v == true))])),
        ],
      ]),
    );
  }
}
