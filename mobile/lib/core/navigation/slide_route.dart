import 'package:flutter/material.dart';

/// Smooth RTL-friendly slide transition (220ms easeOutCubic, zero jank).
class FlatSlidePageRoute<T> extends PageRouteBuilder<T> {
  final Widget page;

  FlatSlidePageRoute({required this.page})
      : super(
          transitionDuration: const Duration(milliseconds: 220),
          reverseTransitionDuration: const Duration(milliseconds: 180),
          pageBuilder: (_, __, ___) => page,
          transitionsBuilder: (context, animation, secondaryAnimation, child) {
            final isRtl = Directionality.of(context) == TextDirection.rtl;
            final beginOffset = Offset(isRtl ? -0.18 : 0.18, 0);
            final curve = CurvedAnimation(
              parent: animation,
              curve: Curves.easeOutCubic,
              reverseCurve: Curves.easeInCubic,
            );

            return SlideTransition(
              position: Tween<Offset>(begin: beginOffset, end: Offset.zero).animate(curve),
              child: FadeTransition(
                opacity: Tween<double>(begin: 0.4, end: 1.0).animate(curve),
                child: child,
              ),
            );
          },
        );
}
