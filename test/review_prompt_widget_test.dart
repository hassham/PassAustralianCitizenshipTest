import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:pass_citizenship_test/app.dart';
import 'package:pass_citizenship_test/data/database/app_database.dart';
import 'package:pass_citizenship_test/features/exams/application/exam_controller.dart';
import 'package:pass_citizenship_test/features/exams/application/review_prompt.dart';
import 'package:pass_citizenship_test/features/practice/application/practice_controller.dart';

import 'support/fake_store_review.dart';

void main() {
  setUp(() {
    // Assets cached by one test never resolve inside the next test's clock.
    rootBundle.clear();
    PackageInfo.setMockInitialValues(
      appName: 'Pass Citizenship Test',
      packageName: 'test',
      version: '1.0.2',
      buildNumber: '5',
      buildSignature: '',
    );
  });

  for (final passed in [true, false]) {
    for (final systemBack in [false, true]) {
      final outcome = passed ? 'passed' : 'failed';
      final exit = systemBack ? 'system back' : 'Back to exams';
      testWidgets('$outcome exam, leaving by $exit', (tester) async {
        await tester.binding.setSurfaceSize(const Size(430, 1200));
        addTearDown(() => tester.binding.setSurfaceSize(null));

        final store = FakeStoreReview();
        final database = AppDatabase.forTesting(NativeDatabase.memory());
        final container = ProviderContainer(
          overrides: [
            databaseProvider.overrideWithValue(database),
            storeReviewProvider.overrideWithValue(store),
          ],
        );
        addTearDown(container.dispose);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const CitizenshipStudyApp(),
          ),
        );
        await _settle(tester);
        await tester.tap(find.text('Exams'));
        await _settle(tester);
        await tester.tap(find.text('Start mock exam'));
        await _settle(tester);
        await tester.tap(find.text('Start exam'));
        await _settle(tester);

        final notifier = container.read(examControllerProvider.notifier);
        if (passed) {
          final questions = container.read(examControllerProvider).questions;
          for (var index = 0; index < questions.length; index++) {
            await tester.runAsync(() => notifier.goTo(index));
            await tester.runAsync(
              () => notifier.selectAnswer(questions[index].correctIndex),
            );
          }
        }
        await tester.runAsync(notifier.submit);
        await _settle(tester);

        expect(find.text('Exam results'), findsOneWidget);
        expect(container.read(examControllerProvider).result!.passed, passed);
        expect(store.requests, 0, reason: 'never while results are open');

        if (systemBack) {
          await tester.binding.handlePopRoute();
        } else {
          await tester.scrollUntilVisible(
            find.text('Back to exams'),
            300,
            scrollable: find.byType(Scrollable).first,
          );
          await tester.tap(find.text('Back to exams'));
        }
        // Long enough for the slower page transitions of newer Flutter.
        await _settle(tester, steps: 60);

        expect(find.text('Exam results'), findsNothing);
        expect(store.requests, passed ? 1 : 0);
      });
    }
  }
}

Future<void> _settle(WidgetTester tester, {int steps = 15}) async {
  for (var i = 0; i < steps; i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await tester.pump(const Duration(milliseconds: 20));
  }
}
