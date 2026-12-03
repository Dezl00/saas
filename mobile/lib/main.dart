import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/auth_provider.dart';
import 'features/auth/login_screen.dart';
import 'features/store/store_shell.dart';
import 'features/admin/admin_shell.dart';
import 'features/store/onboarding_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: AlmenuApp()));
}

class AlmenuApp extends ConsumerWidget {
  const AlmenuApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);

    return MaterialApp(
      title: 'منصتك',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: AppTheme.build(authState.palette),
      home: _buildHome(authState),
    );
  }

  Widget _buildHome(AuthState state) {
    if (!state.initialized) {
      return const Scaffold(
        backgroundColor: Colors.white,
        body: Center(child: SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2))),
      );
    }

    if (!state.isAuthenticated) {
      return const LoginScreen();
    }

    if (state.role == 'ADMIN' && state.impersonatingStoreId == null) {
      return const AdminShell();
    }

    final onboardingStep = int.tryParse(
          state.bootstrap?['user']?['onboardingStep']?.toString() ?? '',
        ) ?? 4;
    if (state.role == 'OWNER' && onboardingStep < 4) {
      return StoreOnboardingScreen(key: ValueKey('onboarding-$onboardingStep'), initialStep: onboardingStep);
    }

    return StoreShell(key: ValueKey(state.storeId));
  }
}
