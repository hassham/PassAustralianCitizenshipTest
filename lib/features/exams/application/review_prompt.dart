import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:in_app_review/in_app_review.dart';
import 'package:package_info_plus/package_info_plus.dart';

import '../../../core/services/app_logger.dart';
import '../../../data/database/app_database.dart';
import '../../practice/application/practice_controller.dart';

/// The app store's own rating dialog. The store decides whether it is shown.
abstract interface class StoreReview {
  Future<bool> isAvailable();
  Future<void> requestReview();
}

class InAppStoreReview implements StoreReview {
  const InAppStoreReview();

  @override
  Future<bool> isAvailable() => InAppReview.instance.isAvailable();

  @override
  Future<void> requestReview() => InAppReview.instance.requestReview();
}

/// Asks for a store rating after a passed mock exam, at most once per app
/// version. The only thing stored is the version last asked, on this device.
class ReviewPromptService {
  ReviewPromptService(
    this.database,
    this.storeReview, {
    Future<String> Function()? appVersion,
  }) : _appVersion = appVersion ?? _installedVersion;

  static const settingKey = 'review_prompt_version';

  final AppDatabase database;
  final StoreReview storeReview;
  final Future<String> Function() _appVersion;
  bool _busy = false;

  static Future<String> _installedVersion() async =>
      (await PackageInfo.fromPlatform()).version;

  Future<void> requestAfterPassedExam() async {
    if (_busy) return;
    _busy = true;
    try {
      final version = await _appVersion();
      final asked = await (database.select(
        database.appSettings,
      )..where((row) => row.key.equals(settingKey))).getSingleOrNull();
      if (asked?.value == version) return;
      if (!await storeReview.isAvailable()) return;
      await database
          .into(database.appSettings)
          .insertOnConflictUpdate(
            AppSettingsCompanion.insert(key: settingKey, value: version),
          );
      await storeReview.requestReview();
    } catch (error) {
      // A rating request must never interrupt study.
      AppLogger.warning(
        'Store review request was unavailable',
        fields: {'error': error.toString()},
      );
    } finally {
      _busy = false;
    }
  }
}

final storeReviewProvider = Provider<StoreReview>(
  (ref) => const InAppStoreReview(),
);

final reviewPromptProvider = Provider<ReviewPromptService>(
  (ref) => ReviewPromptService(
    ref.watch(databaseProvider),
    ref.watch(storeReviewProvider),
  ),
);
