import 'package:pass_citizenship_test/features/exams/application/review_prompt.dart';

class FakeStoreReview implements StoreReview {
  bool available = true;
  Object? error;
  int requests = 0;

  @override
  Future<bool> isAvailable() async => available;

  @override
  Future<void> requestReview() async {
    if (error != null) throw error!;
    requests++;
  }
}
