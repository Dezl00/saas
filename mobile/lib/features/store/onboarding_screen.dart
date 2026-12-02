import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/auth_provider.dart';
import '../../core/widgets/image_upload_field.dart';

class StoreOnboardingScreen extends ConsumerStatefulWidget {
  final int initialStep;
  const StoreOnboardingScreen({super.key, required this.initialStep});
  @override ConsumerState<StoreOnboardingScreen> createState() => _StoreOnboardingScreenState();
}

class _StoreOnboardingScreenState extends ConsumerState<StoreOnboardingScreen> {
  late int _step;
  bool _busy = false;
  String? _error, _subdomain;
  Color _color = const Color(0xfff97316);
  final _name = TextEditingController(), _logo = TextEditingController(), _phone = TextEditingController(), _whatsapp = TextEditingController(), _address = TextEditingController();
  static const _colors = [Color(0xff8b5cf6),Color(0xff3b82f6),Color(0xff10b981),Color(0xfff97316),Color(0xffef4444),Color(0xff1e293b)];
  @override void initState(){super.initState();_step=widget.initialStep.clamp(1,3);final store=ref.read(authProvider).bootstrap?['store'];_name.text=store?['name']?.toString()??'';_phone.text=store?['phone']?.toString()??'';_whatsapp.text=store?['whatsappNumber']?.toString()??'';_address.text=store?['address']?.toString()??'';_subdomain=store?['subdomain']?.toString();}
  @override void dispose(){for(final c in [_name,_logo,_phone,_whatsapp,_address]){c.dispose();}super.dispose();}
  Future<void> _submit({bool skip=false})async{setState(()=>_busy=true);try{final body=<String,dynamic>{'step':_step,'action':skip?'skip':'continue'};if(!skip&&_step==1)body.addAll({'name':_name.text.trim(),'logo':_logo.text.trim(),'primaryColor':'#${_color.value.toRadixString(16).substring(2)}'});if(!skip&&_step==2)body.addAll({'phone':_phone.text.trim(),'whatsappNumber':_whatsapp.text.trim(),'address':_address.text.trim()});final r=await ref.read(apiClientProvider).dio.post('/store/onboarding',data:body);final d=r.data['data'];if(d['subdomain']!=null)_subdomain=d['subdomain'].toString();if(d['complete']==true){await ref.read(authProvider.notifier).refreshBootstrap();return;}if(mounted)setState(()=>_step=d['onboardingStep'] as int);}on DioException catch(e){if(mounted)setState(()=>_error=e.response?.data is Map?e.response?.data['error']?.toString()??'تعذر حفظ الإعداد':'تعذر حفظ الإعداد');}finally{if(mounted)setState(()=>_busy=false);}}
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final stepContent = switch (_step) {
      1 => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'اسم المتجر', prefixIcon: Icon(Icons.storefront_outlined)),
            ),
            const SizedBox(height: 14),
            ImageUploadField(controller: _logo, label: 'شعار المتجر (اختياري)'),
            const SizedBox(height: 18),
            Text('لون الهوية', style: theme.textTheme.titleMedium),
            const SizedBox(height: 10),
            Wrap(
              spacing: 12,
              children: [
                for (final color in _colors)
                  InkWell(
                    onTap: () => setState(() => _color = color),
                    customBorder: const CircleBorder(),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 150),
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(
                        color: color,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: _color == color ? theme.colorScheme.onSurface : Colors.transparent,
                          width: 2,
                        ),
                        boxShadow: _color == color
                            ? [BoxShadow(color: color.withValues(alpha: .25), blurRadius: 8)]
                            : [],
                      ),
                      child: _color == color ? const Icon(Icons.check, color: Colors.white, size: 18) : null,
                    ),
                  ),
              ],
            ),
            if (_subdomain != null && _subdomain!.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 18),
                child: Text(
                  'الرابط الحالي: $_subdomain.almenu.pro',
                  textDirection: TextDirection.ltr,
                  style: theme.textTheme.bodySmall,
                ),
              ),
          ],
        ),
      2 => Column(
          children: [
            TextField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'الهاتف العام', prefixIcon: Icon(Icons.phone_outlined)),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _whatsapp,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'واتساب الطلبات', prefixIcon: Icon(Icons.chat_outlined)),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _address,
              maxLines: 2,
              decoration: const InputDecoration(labelText: 'العنوان الرئيسي', prefixIcon: Icon(Icons.location_on_outlined)),
            ),
          ],
        ),
      _ => Column(
          children: [
            CircleAvatar(
              radius: 38,
              backgroundColor: theme.colorScheme.primaryContainer,
              child: Icon(Icons.rocket_launch_rounded, size: 38, color: theme.colorScheme.primary),
            ),
            const SizedBox(height: 16),
            Text('مبروك! متجرك جاهز', style: theme.textTheme.titleLarge),
            const SizedBox(height: 8),
            const Text('يمكنك تعديل بيانات المتجر لاحقًا من الإعدادات.', textAlign: TextAlign.center),
            if (_subdomain != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: SelectableText(
                  '$_subdomain.almenu.pro',
                  textDirection: TextDirection.ltr,
                  style: TextStyle(color: theme.colorScheme.primary, fontWeight: FontWeight.w700),
                ),
              ),
          ],
        ),
    };

    return Scaffold(
      backgroundColor: theme.colorScheme.surfaceContainerLowest,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Row(
                  children: [
                    for (var index = 1; index <= 3; index++)
                      Expanded(
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          margin: EdgeInsetsDirectional.only(end: index < 3 ? 8 : 0),
                          height: 5,
                          decoration: BoxDecoration(
                            color: index <= _step ? theme.colorScheme.primary : theme.colorScheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 26),
                Text(
                  switch (_step) { 1 => 'هوية متجرك', 2 => 'بيانات التواصل', _ => 'متجرك جاهز' },
                  style: theme.textTheme.headlineMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  switch (_step) {
                    1 => 'ابدأ باسم وشكل يعكسان نشاطك.',
                    2 => 'أضف وسائل التواصل التي يراها عملاؤك.',
                    _ => 'تم إعداد الأساس. أكمل إلى لوحة التحكم متى شئت.',
                  },
                  style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurfaceVariant),
                ),
                const SizedBox(height: 22),
                if (_error != null)
                  Card(
                    color: theme.colorScheme.errorContainer,
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Text(_error!, style: TextStyle(color: theme.colorScheme.onErrorContainer)),
                    ),
                  ),
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 220),
                  child: Card(
                    key: ValueKey(_step),
                    child: Padding(padding: const EdgeInsets.all(18), child: stepContent),
                  ),
                ),
                const SizedBox(height: 18),
                FilledButton.icon(
                  onPressed: _busy ? null : () => _submit(),
                  icon: _busy
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                      : Icon(_step == 3 ? Icons.check_rounded : Icons.arrow_forward_rounded),
                  label: Text(_busy ? 'جارٍ الحفظ…' : _step == 3 ? 'الانتقال إلى لوحة التحكم' : 'متابعة'),
                ),
                if (_step < 3)
                  TextButton(
                    onPressed: _busy ? null : () => _submit(skip: true),
                    child: const Text('تخطي هذه الخطوة'),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
