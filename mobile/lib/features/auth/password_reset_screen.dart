import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'auth_provider.dart';

class PasswordResetScreen extends ConsumerStatefulWidget {
  const PasswordResetScreen({super.key});
  @override ConsumerState<PasswordResetScreen> createState() => _PasswordResetScreenState();
}

class _PasswordResetScreenState extends ConsumerState<PasswordResetScreen> {
  final _email = TextEditingController();
  final _otp = TextEditingController();
  final _password = TextEditingController();
  int _stage = 0;
  bool _busy = false, _showPassword = false;
  String? _error;
  @override void dispose() { _email.dispose(); _otp.dispose(); _password.dispose(); super.dispose(); }

  String _errorMessage(DioException e, String fallback) => e.response?.data is Map ? (e.response?.data['error']?.toString() ?? fallback) : fallback;
  Future<void> _send() async {
    if (!_email.text.contains('@')) { setState(() => _error = 'أدخل بريدًا إلكترونيًا صحيحًا'); return; }
    setState(() { _busy = true; _error = null; });
    try { await ref.read(apiClientProvider).dio.post('/auth/password-reset', data: {'email': _email.text.trim()}); if (mounted) setState(() => _stage = 1); }
    on DioException catch (e) { if (mounted) setState(() => _error = _errorMessage(e, 'تعذر إرسال كود التحقق')); }
    finally { if (mounted) setState(() => _busy = false); }
  }
  Future<void> _reset() async {
    if (_otp.text.length != 6 || _password.text.length < 6) { setState(() => _error = 'أدخل الكود المكون من 6 أرقام وكلمة مرور من 6 أحرف على الأقل'); return; }
    setState(() { _busy = true; _error = null; });
    try { await ref.read(apiClientProvider).dio.patch('/auth/password-reset', data: {'email': _email.text.trim(), 'otpCode': _otp.text.trim(), 'password': _password.text}); if (mounted) setState(() => _stage = 2); }
    on DioException catch (e) { if (mounted) setState(() => _error = _errorMessage(e, 'تعذر تغيير كلمة المرور')); }
    finally { if (mounted) setState(() => _busy = false); }
  }
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('استعادة كلمة المرور')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            child: Padding(
              key: ValueKey(_stage),
              padding: const EdgeInsets.all(24),
              child: _stage == 2 ? _success(context) : _form(context),
            ),
          ),
        ),
      ),
    ),
  );
  Widget _form(BuildContext context) => ListView(shrinkWrap: true, children: [
    CircleAvatar(radius: 32, backgroundColor: Theme.of(context).colorScheme.primaryContainer, child: Icon(Icons.lock_reset_rounded, color: Theme.of(context).colorScheme.primary, size: 30)),
    const SizedBox(height: 20), Text(_stage == 0 ? 'استعادة كلمة المرور' : 'تعيين كلمة مرور جديدة', textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
    const SizedBox(height: 8), Text(_stage == 0 ? 'أدخل بريدك وسنرسل لك كود تحقق صالحًا لمدة 15 دقيقة.' : 'أدخل الكود المرسل إلى ${_email.text} ثم اختر كلمة مرور جديدة.', textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
    const SizedBox(height: 24), if (_error != null) Card(color: Theme.of(context).colorScheme.errorContainer, child: Padding(padding: const EdgeInsets.all(12), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.onErrorContainer)))),
    if (_stage == 0) TextField(controller: _email, keyboardType: TextInputType.emailAddress, textDirection: TextDirection.ltr, decoration: const InputDecoration(labelText: 'البريد الإلكتروني', prefixIcon: Icon(Icons.email_outlined)), onSubmitted: (_) => _send())
    else ...[
      TextField(controller: _otp, keyboardType: TextInputType.number, maxLength: 6, textAlign: TextAlign.center, textDirection: TextDirection.ltr, decoration: const InputDecoration(labelText: 'كود التحقق', counterText: '', prefixIcon: Icon(Icons.verified_user_outlined))),
      const SizedBox(height: 12), TextField(controller: _password, obscureText: !_showPassword, textDirection: TextDirection.ltr, decoration: InputDecoration(labelText: 'كلمة المرور الجديدة', prefixIcon: const Icon(Icons.lock_outline), suffixIcon: IconButton(onPressed: () => setState(() => _showPassword = !_showPassword), icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility)))),
      Align(alignment: AlignmentDirectional.centerEnd, child: TextButton(onPressed: _busy ? null : _send, child: const Text('إعادة إرسال الكود'))),
    ],
    const SizedBox(height: 20), FilledButton.icon(onPressed: _busy ? null : (_stage == 0 ? _send : _reset), icon: _busy ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : Icon(_stage == 0 ? Icons.send_outlined : Icons.check_rounded), label: Text(_busy ? 'جارٍ التنفيذ…' : (_stage == 0 ? 'إرسال كود التحقق' : 'حفظ كلمة المرور'))),
  ]);
  Widget _success(BuildContext context) => Column(mainAxisAlignment: MainAxisAlignment.center, children: [CircleAvatar(radius: 36, backgroundColor: Theme.of(context).colorScheme.primaryContainer, child: Icon(Icons.check_rounded, color: Theme.of(context).colorScheme.primary, size: 38)), const SizedBox(height: 20), Text('تم تغيير كلمة المرور', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height: 8), const Text('يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.', textAlign: TextAlign.center), const SizedBox(height: 24), FilledButton(onPressed: () => Navigator.pop(context), child: const Text('العودة لتسجيل الدخول'))]);
}
