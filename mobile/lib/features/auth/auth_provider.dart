import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/offline/sync_engine.dart';
import '../../core/theme/app_theme.dart';

final apiClientProvider = Provider<ApiClient>((ref) => ApiClient());
final syncEngineProvider = Provider<OfflineSyncEngine>(
  (ref) => OfflineSyncEngine(ref.watch(apiClientProvider)),
);

class AuthState {
  final bool initialized;
  final bool isAuthenticated;
  final bool loading;
  final String? error;
  final String? role;
  final String? storeId;
  final String? impersonatingStoreId;
  final bool requiresVerification;
  final String? verificationEmail;
  final AppPalette palette;
  final Map<String, dynamic>? bootstrap;

  const AuthState({
    this.initialized = false,
    this.isAuthenticated = false,
    this.loading = false,
    this.error,
    this.role,
    this.storeId,
    this.impersonatingStoreId,
    this.requiresVerification = false,
    this.verificationEmail,
    this.palette = const AppPalette(),
    this.bootstrap,
  });

  AuthState copyWith({
    bool? initialized,
    bool? isAuthenticated,
    bool? loading,
    String? error,
    String? role,
    String? storeId,
    String? impersonatingStoreId,
    bool? requiresVerification,
    String? verificationEmail,
    bool clearVerification = false,
    AppPalette? palette,
    Map<String, dynamic>? bootstrap,
  }) {
    return AuthState(
      initialized: initialized ?? this.initialized,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      loading: loading ?? this.loading,
      error: error,
      role: role ?? this.role,
      storeId: storeId ?? this.storeId,
      impersonatingStoreId: impersonatingStoreId ?? this.impersonatingStoreId,
      requiresVerification: clearVerification ? false : (requiresVerification ?? this.requiresVerification),
      verificationEmail: clearVerification ? null : (verificationEmail ?? this.verificationEmail),
      palette: palette ?? this.palette,
      bootstrap: bootstrap ?? this.bootstrap,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final ApiClient api;
  final OfflineSyncEngine sync;

  AuthNotifier(this.api, this.sync) : super(const AuthState()) {
    _init();
  }

  void clearPendingRegistration() => state = state.copyWith(clearVerification: true, error: null);

  Future<void> _init() async {
    final token = await api.getAccessToken();
    final cachedBootstrap =
        await sync.readCache<Map<String, dynamic>>('bootstrap');

    if (token != null && cachedBootstrap != null) {
      final user = cachedBootstrap['user'] as Map<String, dynamic>?;
      final theme = cachedBootstrap['theme'] as Map<String, dynamic>?;
      state = AuthState(
        initialized: true,
        isAuthenticated: true,
        role: user?['role'] as String?,
        storeId: user?['storeId'] as String?,
        impersonatingStoreId: user?['impersonatingStoreId'] as String?,
        palette: AppPalette.fromJson(theme),
        bootstrap: cachedBootstrap,
      );
      // Silent background refresh
      refreshBootstrap();

      return;
    }

    if (token != null) {
      await refreshBootstrap();
    }
    state = state.copyWith(initialized: true);
  }

  Future<bool> refreshBootstrap() async {
    try {
      final res = await api.dio.get('/bootstrap');
      if (res.statusCode == 200 && res.data['ok'] == true) {
        final data = Map<String, dynamic>.from(res.data['data']);
        await sync.writeCache('bootstrap', data);
        final user = data['user'] as Map<String, dynamic>?;
        final theme = data['theme'] as Map<String, dynamic>?;
        state = AuthState(
          initialized: true,
          isAuthenticated: true,
          role: user?['role'] as String?,
          storeId: user?['storeId'] as String?,
          impersonatingStoreId: user?['impersonatingStoreId'] as String?,
          palette: AppPalette.fromJson(theme),
          bootstrap: data,
        );
        return true;
      }
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) await logout();
    }
    return false;
  }

  String _extractDioError(DioException e, String fallback) {
    final data = e.response?.data;
    if (data is Map && data['error'] != null) {
      return data['error'].toString();
    }
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return 'انتهت مهلة الاتصال بالسيرفر، حاول مرة أخرى';
    }
    if (e.type == DioExceptionType.connectionError) {
      return 'تعذر الاتصال بالسيرفر، تحقق من اتصال الإنترنت';
    }
    return fallback;
  }

  Future<bool> loginOwnerOrAdmin(String email, String password) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await api.dio.post('/auth/login', data: {
        'email': email,
        'password': password,
      });
      final data = res.data['data'];
      await api.saveTokens(data['accessToken'], data['refreshToken']);
      if (await refreshBootstrap()) return true;
      state = state.copyWith(
          loading: false, error: 'تعذر تحميل الحساب. حاول مجدداً');
      return false;
    } on DioException catch (e) {
      state = state.copyWith(
          loading: false, error: _extractDioError(e, 'فشل تسجيل الدخول'));
      return false;
    } catch (_) {
      state = state.copyWith(
          loading: false, error: 'حدث خطأ غير متوقع أثناء تسجيل الدخول');
      return false;
    }
  }

  Future<bool> loginStaff(
      String username, String password, String subdomain) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await api.dio.post('/auth/login', data: {
        'loginType': 'staff',
        'username': username,
        'password': password,
        'storeSubdomain': subdomain,
      });
      final data = res.data['data'];
      await api.saveTokens(data['accessToken'], data['refreshToken']);
      if (await refreshBootstrap()) return true;
      state = state.copyWith(
          loading: false, error: 'تعذر تحميل الحساب. حاول مجدداً');
      return false;
    } on DioException catch (e) {
      state = state.copyWith(
          loading: false, error: _extractDioError(e, 'فشل تسجيل الدخول'));
      return false;
    } catch (_) {
      state = state.copyWith(
          loading: false, error: 'حدث خطأ غير متوقع أثناء تسجيل الدخول');
      return false;
    }
  }

  Future<bool> register(
      String name, String email, String password, String phone) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await api.dio.post('/auth/register', data: {
        'name': name,
        'email': email,
        'password': password,
        'phone': phone,
      });
      final data = res.data['data'];
      if (data['needsVerification'] == true) {
        state = state.copyWith(
          loading: false,
          requiresVerification: true,
          verificationEmail: data['email']?.toString(),
        );
        return false;
      }
      await api.saveTokens(data['accessToken'], data['refreshToken']);
      if (await refreshBootstrap()) return true;
      state = state.copyWith(
          loading: false, error: 'تعذر تحميل الحساب. حاول مجدداً');
      return false;
    } on DioException catch (e) {
      state = state.copyWith(
          loading: false, error: _extractDioError(e, 'فشل إنشاء الحساب'));
      return false;
    } catch (_) {
      state = state.copyWith(
          loading: false, error: 'حدث خطأ غير متوقع أثناء إنشاء الحساب');
      return false;
    }
  }

  Future<bool> verifyRegistration(String email, String otpCode) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await api.dio.post('/auth/register/verify', data: {'email': email, 'otpCode': otpCode});
      final data = res.data['data'];
      await api.saveTokens(data['accessToken'], data['refreshToken']);
      if (await refreshBootstrap()) return true;
      state = state.copyWith(loading: false, error: 'تم التحقق لكن تعذر تحميل الحساب');
      return false;
    } on DioException catch (e) {
      state = state.copyWith(loading: false, error: _extractDioError(e, 'تعذر التحقق من الكود'));
      return false;
    }
  }

  Future<bool> resendRegistrationCode(String email) async {
    try {
      await api.dio.post('/auth/register/resend', data: {'email': email});
      state = state.copyWith(error: null);
      return true;
    } on DioException catch (e) {
      state = state.copyWith(error: _extractDioError(e, 'تعذر إعادة إرسال الكود'));
      return false;
    }
  }

  Future<void> impersonateStore(String? storeId) async {
    try {
      final res =
          await api.dio.post('/admin/stores', data: {'storeId': storeId});
      final data = res.data['data'];
      await api.saveTokens(data['accessToken'], data['refreshToken']);
      if (!await refreshBootstrap()) await logout();
    } on DioException catch (e) {
      state = state.copyWith(error: _extractDioError(e, 'تعذر تغيير المتجر'));
    }
  }

  Future<void> logout() async {
    await api.clearTokens();
    await sync.clearAll();
    state = const AuthState(initialized: true, isAuthenticated: false);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(
      ref.watch(apiClientProvider), ref.watch(syncEngineProvider));
});
