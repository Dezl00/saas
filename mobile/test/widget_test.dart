import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:almenu_mobile/main.dart';

void main() {
  testWidgets('AlmenuApp renders without crashing', (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: AlmenuApp()));
    expect(find.byType(AlmenuApp), findsOneWidget);
  });
}
