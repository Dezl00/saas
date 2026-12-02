import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppPalette {
  final Color primary50;
  final Color primary100;
  final Color primary500;
  final Color primary600;
  final Color primary700;

  static const Color surface50 = Color(0xFFF9FAFB);
  static const Color surface100 = Color(0xFFF3F4F6);
  static const Color surface200 = Color(0xFFE5E7EB);
  static const Color surface400 = Color(0xFF9CA3AF);
  static const Color surface500 = Color(0xFF6B7280);
  static const Color surface950 = Color(0xFF111827);

  static const Color success50 = Color(0xFFECFDF5);
  static const Color success600 = Color(0xFF059669);
  static const Color warning50 = Color(0xFFFFFBEB);
  static const Color warning600 = Color(0xFFD97706);
  static const Color error50 = Color(0xFFFEF2F2);
  static const Color error600 = Color(0xFFDC2626);

  const AppPalette({
    this.primary50 = const Color(0xFFEEFBF0),
    this.primary100 = const Color(0xFFD7F5DC),
    this.primary500 = const Color(0xFF22C55E),
    this.primary600 = const Color(0xFF16A34A),
    this.primary700 = const Color(0xFF15803D),
  });

  factory AppPalette.fromJson(Map<String, dynamic>? json) {
    if (json == null) return const AppPalette();
    return AppPalette(
      primary50: _parseHex(json['primary50'], const Color(0xFFEEFBF0)),
      primary100: _parseHex(json['primary100'], const Color(0xFFD7F5DC)),
      primary500: _parseHex(json['primary500'], const Color(0xFF22C55E)),
      primary600: _parseHex(json['primary600'], const Color(0xFF16A34A)),
      primary700: _parseHex(json['primary700'], const Color(0xFF15803D)),
    );
  }

  static Color _parseHex(dynamic value, Color fallback) {
    if (value is! String || !value.startsWith('#')) return fallback;
    final hex = value.substring(1);
    if (hex.length == 6) {
      return Color(int.parse('FF$hex', radix: 16));
    }
    if (hex.length == 8) {
      return Color(int.parse('${hex.substring(6, 8)}${hex.substring(0, 6)}', radix: 16));
    }
    return fallback;
  }
}

class AppTheme {
  /// Pure Flat Design Theme: zero shadows, zero gradients, soft 24px/16px radii, Cairo font.
  static ThemeData build(AppPalette palette) {
    final baseText = GoogleFonts.cairoTextTheme().apply(
      bodyColor: AppPalette.surface950,
      displayColor: AppPalette.surface950,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: Colors.white,
      primaryColor: palette.primary600,
      colorScheme: ColorScheme.light(
        primary: palette.primary600,
        onPrimary: Colors.white,
        secondary: palette.primary100,
        onSecondary: palette.primary700,
        surface: Colors.white,
        onSurface: AppPalette.surface950,
        error: AppPalette.error600,
      ),
      textTheme: baseText.copyWith(
        headlineMedium: baseText.headlineMedium?.copyWith(
          fontSize: 22,
          fontWeight: FontWeight.w600,
        ),
        titleLarge: baseText.titleLarge?.copyWith(
          fontSize: 18,
          fontWeight: FontWeight.w600,
        ),
        titleMedium: baseText.titleMedium?.copyWith(
          fontSize: 15,
          fontWeight: FontWeight.w500,
        ),
        bodyMedium: baseText.bodyMedium?.copyWith(
          fontSize: 14,
          fontWeight: FontWeight.w400,
        ),
      ),
      appBarTheme: const AppBarTheme(
        elevation: 0,
        scrolledUnderElevation: 0,
        shadowColor: Colors.transparent,
        backgroundColor: Colors.white,
        foregroundColor: AppPalette.surface950,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontFamily: 'Cairo',
          fontSize: 17,
          fontWeight: FontWeight.w600,
          color: AppPalette.surface950,
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        shadowColor: Colors.transparent,
        color: Colors.white,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: const BorderSide(color: AppPalette.surface200, width: 1),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 72,
        elevation: 0,
        backgroundColor: Colors.white,
        indicatorColor: palette.primary50,
        indicatorShape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
          fontFamily: 'Cairo',
          fontSize: 11,
          fontWeight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          color: states.contains(WidgetState.selected) ? palette.primary700 : AppPalette.surface500,
        )),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          elevation: 0,
          shadowColor: Colors.transparent,
          backgroundColor: palette.primary600,
          foregroundColor: Colors.white,
          minimumSize: const Size(double.infinity, 50),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppPalette.surface50,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppPalette.surface200),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppPalette.surface200),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.primary600, width: 1.5),
        ),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        elevation: 0,
        backgroundColor: Colors.white,
        selectedItemColor: palette.primary600,
        unselectedItemColor: AppPalette.surface500,
        type: BottomNavigationBarType.fixed,
      ),
      dividerTheme: const DividerThemeData(
        color: AppPalette.surface100,
        thickness: 1,
        space: 1,
      ),
    );
  }
}
