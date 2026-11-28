import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pass_citizenship_test/data/database/app_database.dart';
import 'package:pass_citizenship_test/features/exams/application/review_prompt.dart';

import 'support/fake_store_review.dart';

void main() {
  late AppDatabase database;
  late FakeStoreReview store;
  var version = '1.0.2';

  ReviewPromptService service() =>
      ReviewPromptService(database, store, appVersion: () async => version);

  setUp(() {
    database = AppDatabase.forTesting(NativeDatabase.memory());
    store = FakeStoreReview();
    version = '1.0.2';
  });
  tearDown(() => database.close());

  test('asks once per app version, including after a restart', () async {
    await service().requestAfterPassedExam();
    await service().requestAfterPassedExam();
    expect(store.requests, 1);

    version = '1.0.3';
    await service().requestAfterPassedExam();
    expect(store.requests, 2);
  });

  test('overlapping calls produce one request', () async {
    final prompt = service();
    await Future.wait([
      prompt.requestAfterPassedExam(),
      prompt.requestAfterPassedExam(),
    ]);
    expect(store.requests, 1);
  });

  test('does not use up the version when the store is unavailable', () async {
    store.available = false;
    await service().requestAfterPassedExam();
    expect(store.requests, 0);

    store.available = true;
    await service().requestAfterPassedExam();
    expect(store.requests, 1);
  });

  test('a store failure is silent', () async {
    store.error = Exception('offline');
    await expectLater(service().requestAfterPassedExam(), completes);
  });
}
