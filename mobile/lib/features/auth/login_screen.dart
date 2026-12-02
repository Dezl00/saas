import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/navigation/slide_route.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/flat_widgets.dart';
import 'auth_provider.dart';
import 'password_reset_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  bool _isStaff = false;
  final _emailOrUserCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _subdomainCtrl = TextEditingController();

  @override
  void dispose() {
    _emailOrUserCtrl.dispose();
    _passwordCtrl.dispose();
    _subdomainCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final notifier = ref.read(authProvider.notifier);
    if (_isStaff) {
      await notifier.loginStaff(
        _emailOrUserCtrl.text.trim(),
        _passwordCtrl.text,
        _subdomainCtrl.text.trim(),
      );
    } else {
      await notifier.loginOwnerOrAdmin(
        _emailOrUserCtrl.text.trim(),
        _passwordCtrl.text,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(authProvider);

    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 36),
              Text(
                'تسجيل الدخول',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 6),
              const Text(
                'أهلاً بك! سجّل دخولك لإدارة متجرك وطلباتك',
                style: TextStyle(color: AppPalette.surface500, fontSize: 14),
              ),
              const SizedBox(height: 28),

              if (state.error != null) ...[
                _ErrorBanner(message: state.error!),
                const SizedBox(height: 16),
              ],

              if (_isStaff) ...[
                TextField(
                  controller: _subdomainCtrl,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(labelText: 'رابط المتجر (Subdomain)'),
                ),
                const SizedBox(height: 12),
              ],

              TextField(
                controller: _emailOrUserCtrl,
                keyboardType: _isStaff ? TextInputType.text : TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                decoration: InputDecoration(
                  labelText: _isStaff ? 'اسم المستخدم للموظف' : 'البريد الإلكتروني',
                ),
              ),
              const SizedBox(height: 12),

              TextField(
                controller: _passwordCtrl,
                obscureText: true,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => state.loading ? null : _submit(),
                decoration: const InputDecoration(labelText: 'كلمة المرور'),
              ),
              if (!_isStaff)
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: TextButton(
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const PasswordResetScreen()),
                    ),
                    child: const Text('نسيت كلمة المرور؟'),
                  ),
                ),
              const SizedBox(height: 10),

              Align(
                alignment: AlignmentDirectional.centerEnd,
                child: GestureDetector(
                  onTap: () => setState(() => _isStaff = !_isStaff),
                  child: Text(
                    _isStaff ? 'تسجيل الدخول كمالك أو أدمن' : 'دخول كموظف متجر؟',
                    style: TextStyle(
                      color: Theme.of(context).primaryColor,
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),

              FlatPressButton(
                onTap: state.loading ? null : _submit,
                child: Center(
                  child: state.loading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text(
                          'دخول',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 24),

              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text(
                    'ليس لديك حساب؟ ',
                    style: TextStyle(color: AppPalette.surface500, fontSize: 14),
                  ),
                  GestureDetector(
                    onTap: () {
                      Navigator.of(context).push(
                        FlatSlidePageRoute(page: const RegisterScreen()),
                      );
                    },
                    child: Text(
                      'إنشاء حساب',
                      style: TextStyle(
                        color: Theme.of(context).primaryColor,
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    ref.read(authProvider.notifier).clearPendingRegistration();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final state = ref.read(authProvider);
    final ok = state.requiresVerification
        ? await ref.read(authProvider.notifier).verifyRegistration(
            state.verificationEmail ?? _emailCtrl.text.trim(), _otpCtrl.text.trim())
        : await ref.read(authProvider.notifier).register(
          _nameCtrl.text.trim(),
          _emailCtrl.text.trim(),
          _passwordCtrl.text,
          _phoneCtrl.text.trim(),
        );
    if (ok && mounted) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(authProvider);

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(title: const Text('')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                state.requiresVerification ? 'التحقق من البريد الإلكتروني' : 'إنشاء حساب جديد',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 6),
              Text(
                state.requiresVerification
                    ? 'أدخل كود التحقق المكوّن من 6 أرقام الذي أرسلناه إلى ${state.verificationEmail ?? _emailCtrl.text}'
                    : 'أنشئ متجرك الإلكتروني الآن وابدأ في استقبال الطلبات',
                style: const TextStyle(color: AppPalette.surface500, fontSize: 14),
              ),
              const SizedBox(height: 24),

              if (state.error != null) ...[
                _ErrorBanner(message: state.error!),
                const SizedBox(height: 16),
              ],

              if (state.requiresVerification) ...[
                TextField(
                  controller: _otpCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  textDirection: TextDirection.ltr,
                  decoration: const InputDecoration(labelText: 'كود التحقق', counterText: ''),
                ),
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: TextButton(
                    onPressed: state.loading ? null : () => ref.read(authProvider.notifier).resendRegistrationCode(state.verificationEmail ?? _emailCtrl.text.trim()),
                    child: const Text('إعادة إرسال الكود'),
                  ),
                ),
              ] else ...[
              TextField(
                controller: _nameCtrl,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(labelText: 'الاسم الكامل'),
              ),
              const SizedBox(height: 12),

              TextField(
                controller: _phoneCtrl,
                keyboardType: TextInputType.phone,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(labelText: 'رقم الهاتف'),
              ),
              const SizedBox(height: 12),

              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(labelText: 'البريد الإلكتروني'),
              ),
              const SizedBox(height: 12),

              TextField(
                controller: _passwordCtrl,
                obscureText: true,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => state.loading ? null : _submit(),
                decoration: const InputDecoration(labelText: 'كلمة المرور'),
              ),
              ],
              const SizedBox(height: 24),

              FlatPressButton(
                onTap: state.loading ? null : _submit,
                child: Center(
                  child: state.loading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(
                          state.requiresVerification ? 'تأكيد البريد وإنشاء المتجر' : 'إنشاء الحساب',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 24),

              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text(
                    'لديك حساب بالفعل؟ ',
                    style: TextStyle(color: AppPalette.surface500, fontSize: 14),
                  ),
                  GestureDetector(
                    onTap: () => Navigator.of(context).pop(),
                    child: Text(
                      'تسجيل الدخول',
                      style: TextStyle(
                        color: Theme.of(context).primaryColor,
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  final String message;
  const _ErrorBanner({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppPalette.error50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppPalette.error600.withValues(alpha: 0.3)),
      ),
      child: Text(
        message,
        style: const TextStyle(color: AppPalette.error600, fontSize: 13),
      ),
    );
  }
}
