import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/flat_widgets.dart';
import 'auth_provider.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  int _mode = 0; // 0 = Owner/Admin, 1 = Staff, 2 = Register
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _usernameCtrl = TextEditingController();
  final _subdomainCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _usernameCtrl.dispose();
    _subdomainCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final notifier = ref.read(authProvider.notifier);
    if (_mode == 0) {
      await notifier.loginOwnerOrAdmin(_emailCtrl.text.trim(), _passwordCtrl.text);
    } else if (_mode == 1) {
      await notifier.loginStaff(
        _usernameCtrl.text.trim(),
        _passwordCtrl.text,
        _subdomainCtrl.text.trim(),
      );
    } else {
      await notifier.register(
        _nameCtrl.text.trim(),
        _emailCtrl.text.trim(),
        _passwordCtrl.text,
        _phoneCtrl.text.trim(),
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
              const SizedBox(height: 24),
              Text(
                _mode == 2 ? 'إنشاء متجر جديد' : 'تسجيل الدخول',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 6),
              const Text(
                'إدارة متجرك والطلبات بسرعة وسلاسة من هاتفك',
                style: TextStyle(color: AppPalette.surface500, fontSize: 14),
              ),
              const SizedBox(height: 24),

              // Flat Segmented Switch
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: AppPalette.surface100,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Row(
                  children: [
                    _buildSegment('تاجر / أدمن', 0),
                    _buildSegment('موظف', 1),
                    _buildSegment('حساب جديد', 2),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              if (state.error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppPalette.error50,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppPalette.error600.withValues(alpha: 0.3)),
                  ),
                  child: Text(
                    state.error!,
                    style: const TextStyle(color: AppPalette.error600, fontSize: 13),
                  ),
                ),
                const SizedBox(height: 16),
              ],

              if (_mode == 2) ...[
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'الاسم الكامل'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'رقم الهاتف'),
                ),
                const SizedBox(height: 12),
              ],

              if (_mode == 1) ...[
                TextField(
                  controller: _subdomainCtrl,
                  decoration: const InputDecoration(labelText: 'رابط المتجر (Subdomain)'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _usernameCtrl,
                  decoration: const InputDecoration(labelText: 'اسم المستخدم للموظف'),
                ),
                const SizedBox(height: 12),
              ] else ...[
                TextField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'البريد الإلكتروني'),
                ),
                const SizedBox(height: 12),
              ],

              TextField(
                controller: _passwordCtrl,
                obscureText: true,
                decoration: const InputDecoration(labelText: 'كلمة المرور'),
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
                      : Text(
                          _mode == 2 ? 'إنشاء الحساب' : 'دخول',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSegment(String label, int index) {
    final active = _mode == index;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _mode = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: active ? Border.all(color: AppPalette.surface200) : null,
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13,
              fontWeight: active ? FontWeight.w600 : FontWeight.w500,
              color: active ? AppPalette.surface950 : AppPalette.surface500,
            ),
          ),
        ),
      ),
    );
  }
}
