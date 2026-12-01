# Code inventory

Generated for the project review on 21 October 2026. Includes authored source under the application, scripts, presentation, and ML-loader paths; excludes dependencies, generated datasets/media, and caches. Line counts include blank lines. An empty file has no non-whitespace content.

Syntax coverage: all listed JavaScript and Python files; 13 nonempty inline HTML scripts also checked. This inventory records file presence and syntax coverage, not a claim of line-by-line semantic verification of every supporting document generator.

| File | Lines | State |
| --- | ---: | --- |
| [backend/server.js](../backend/server.js) | 5 | Source |
| [backend/src/app.js](../backend/src/app.js) | 501 | Source |
| [backend/src/config/database.js](../backend/src/config/database.js) | 0 | Empty scaffold |
| [backend/src/config/db.js](../backend/src/config/db.js) | 0 | Empty scaffold |
| [backend/src/config/env.js](../backend/src/config/env.js) | 0 | Empty scaffold |
| [backend/src/config/server.js](../backend/src/config/server.js) | 0 | Empty scaffold |
| [backend/src/controllers/analyticsController.js](../backend/src/controllers/analyticsController.js) | 0 | Empty scaffold |
| [backend/src/controllers/authController.js](../backend/src/controllers/authController.js) | 0 | Empty scaffold |
| [backend/src/controllers/conflictController.js](../backend/src/controllers/conflictController.js) | 0 | Empty scaffold |
| [backend/src/controllers/notificationController.js](../backend/src/controllers/notificationController.js) | 0 | Empty scaffold |
| [backend/src/controllers/settingsController.js](../backend/src/controllers/settingsController.js) | 0 | Empty scaffold |
| [backend/src/controllers/trainController.js](../backend/src/controllers/trainController.js) | 0 | Empty scaffold |
| [backend/src/controllers/weatherController.js](../backend/src/controllers/weatherController.js) | 0 | Empty scaffold |
| [backend/src/middleware/auth.js](../backend/src/middleware/auth.js) | 0 | Empty scaffold |
| [backend/src/middleware/errorHandler.js](../backend/src/middleware/errorHandler.js) | 0 | Empty scaffold |
| [backend/src/middleware/logger.js](../backend/src/middleware/logger.js) | 0 | Empty scaffold |
| [backend/src/middleware/rateLimiter.js](../backend/src/middleware/rateLimiter.js) | 0 | Empty scaffold |
| [backend/src/models/Analytics.js](../backend/src/models/Analytics.js) | 0 | Empty scaffold |
| [backend/src/models/Conflict.js](../backend/src/models/Conflict.js) | 0 | Empty scaffold |
| [backend/src/models/Notification.js](../backend/src/models/Notification.js) | 0 | Empty scaffold |
| [backend/src/models/Station.js](../backend/src/models/Station.js) | 0 | Empty scaffold |
| [backend/src/models/Train.js](../backend/src/models/Train.js) | 0 | Empty scaffold |
| [backend/src/models/User.js](../backend/src/models/User.js) | 0 | Empty scaffold |
| [backend/src/models/Weather.js](../backend/src/models/Weather.js) | 0 | Empty scaffold |
| [backend/src/routes/analyticsRoutes.js](../backend/src/routes/analyticsRoutes.js) | 0 | Empty scaffold |
| [backend/src/routes/authRoutes.js](../backend/src/routes/authRoutes.js) | 0 | Empty scaffold |
| [backend/src/routes/conflictRoutes.js](../backend/src/routes/conflictRoutes.js) | 0 | Empty scaffold |
| [backend/src/routes/index.js](../backend/src/routes/index.js) | 0 | Empty scaffold |
| [backend/src/routes/notificationRoutes.js](../backend/src/routes/notificationRoutes.js) | 0 | Empty scaffold |
| [backend/src/routes/trainRoutes.js](../backend/src/routes/trainRoutes.js) | 0 | Empty scaffold |
| [backend/src/routes/weatherRoutes.js](../backend/src/routes/weatherRoutes.js) | 0 | Empty scaffold |
| [backend/src/seeders/seed.js](../backend/src/seeders/seed.js) | 0 | Empty scaffold |
| [backend/src/services/ai/cascadePredictor.js](../backend/src/services/ai/cascadePredictor.js) | 105 | Source |
| [backend/src/services/ai/conflictDetection.js](../backend/src/services/ai/conflictDetection.js) | 97 | Source |
| [backend/src/services/ai/fuelOptimizer.js](../backend/src/services/ai/fuelOptimizer.js) | 57 | Source |
| [backend/src/services/ai/reschedulingEngine.js](../backend/src/services/ai/reschedulingEngine.js) | 83 | Source |
| [backend/src/services/kavachService.js](../backend/src/services/kavachService.js) | 0 | Empty scaffold |
| [backend/src/services/sensorService.js](../backend/src/services/sensorService.js) | 0 | Empty scaffold |
| [backend/src/services/weatherService.js](../backend/src/services/weatherService.js) | 0 | Empty scaffold |
| [backend/src/services/websocketService.js](../backend/src/services/websocketService.js) | 0 | Empty scaffold |
| [backend/src/utils/constants.js](../backend/src/utils/constants.js) | 0 | Empty scaffold |
| [backend/src/utils/helpers.js](../backend/src/utils/helpers.js) | 0 | Empty scaffold |
| [backend/src/utils/validators.js](../backend/src/utils/validators.js) | 0 | Empty scaffold |
| [backend/tests/integration/api.test.js](../backend/tests/integration/api.test.js) | 0 | Empty scaffold |
| [backend/tests/unit/auth.test.js](../backend/tests/unit/auth.test.js) | 0 | Empty scaffold |
| [colab_step2_data_cleaning.py](../colab_step2_data_cleaning.py) | 103 | Source |
| [colab_step3_split_and_scaling.py](../colab_step3_split_and_scaling.py) | 121 | Source |
| [colab_step4_model_training.py](../colab_step4_model_training.py) | 109 | Source |
| [colab_step5_live_inference.py](../colab_step5_live_inference.py) | 143 | Source |
| [data/ml_ready_dataset/dataset_loader.py](../data/ml_ready_dataset/dataset_loader.py) | 154 | Source |
| [data_manager.py](../data_manager.py) | 218 | Source |
| [frontend/src/css/animations.css](../frontend/src/css/animations.css) | 0 | Empty scaffold |
| [frontend/src/css/base/reset.css](../frontend/src/css/base/reset.css) | 0 | Empty scaffold |
| [frontend/src/css/base/typography.css](../frontend/src/css/base/typography.css) | 0 | Empty scaffold |
| [frontend/src/css/components/alerts.css](../frontend/src/css/components/alerts.css) | 0 | Empty scaffold |
| [frontend/src/css/components/buttons.css](../frontend/src/css/components/buttons.css) | 0 | Empty scaffold |
| [frontend/src/css/components/charts.css](../frontend/src/css/components/charts.css) | 0 | Empty scaffold |
| [frontend/src/css/components/forms.css](../frontend/src/css/components/forms.css) | 0 | Empty scaffold |
| [frontend/src/css/components/header.css](../frontend/src/css/components/header.css) | 0 | Empty scaffold |
| [frontend/src/css/components/kpi-cards.css](../frontend/src/css/components/kpi-cards.css) | 0 | Empty scaffold |
| [frontend/src/css/components/modals.css](../frontend/src/css/components/modals.css) | 0 | Empty scaffold |
| [frontend/src/css/components/sidebar.css](../frontend/src/css/components/sidebar.css) | 0 | Empty scaffold |
| [frontend/src/css/components/tables.css](../frontend/src/css/components/tables.css) | 0 | Empty scaffold |
| [frontend/src/css/input.css](../frontend/src/css/input.css) | 0 | Empty scaffold |
| [frontend/src/css/output.css](../frontend/src/css/output.css) | 0 | Empty scaffold |
| [frontend/src/css/pages/analytics.css](../frontend/src/css/pages/analytics.css) | 0 | Empty scaffold |
| [frontend/src/css/pages/dashboard.css](../frontend/src/css/pages/dashboard.css) | 0 | Empty scaffold |
| [frontend/src/css/pages/login.css](../frontend/src/css/pages/login.css) | 166 | Source |
| [frontend/src/css/pages/map.css](../frontend/src/css/pages/map.css) | 0 | Empty scaffold |
| [frontend/src/css/theme.css](../frontend/src/css/theme.css) | 1174 | Source |
| [frontend/src/index.html](../frontend/src/index.html) | 28 | Source |
| [frontend/src/js/components/charts.js](../frontend/src/js/components/charts.js) | 0 | Empty scaffold |
| [frontend/src/js/components/header.js](../frontend/src/js/components/header.js) | 0 | Empty scaffold |
| [frontend/src/js/components/kpiCards.js](../frontend/src/js/components/kpiCards.js) | 0 | Empty scaffold |
| [frontend/src/js/components/sidebar.js](../frontend/src/js/components/sidebar.js) | 0 | Empty scaffold |
| [frontend/src/js/core/analyticsEngine.js](../frontend/src/js/core/analyticsEngine.js) | 187 | Source |
| [frontend/src/js/core/api.js](../frontend/src/js/core/api.js) | 0 | Empty scaffold |
| [frontend/src/js/core/app.js](../frontend/src/js/core/app.js) | 0 | Empty scaffold |
| [frontend/src/js/core/constants.js](../frontend/src/js/core/constants.js) | 0 | Empty scaffold |
| [frontend/src/js/core/liveTrainEngine.js](../frontend/src/js/core/liveTrainEngine.js) | 998 | Source |
| [frontend/src/js/core/reschedulingEngine.js](../frontend/src/js/core/reschedulingEngine.js) | 274 | Source |
| [frontend/src/js/core/router.js](../frontend/src/js/core/router.js) | 0 | Empty scaffold |
| [frontend/src/js/core/state.js](../frontend/src/js/core/state.js) | 0 | Empty scaffold |
| [frontend/src/js/core/weatherEngine.js](../frontend/src/js/core/weatherEngine.js) | 1137 | Source |
| [frontend/src/js/pages/analytics.js](../frontend/src/js/pages/analytics.js) | 32 | Source |
| [frontend/src/js/pages/cascadeDelay.js](../frontend/src/js/pages/cascadeDelay.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/conflictAlerts.js](../frontend/src/js/pages/conflictAlerts.js) | 32 | Source |
| [frontend/src/js/pages/controllerApproval.js](../frontend/src/js/pages/controllerApproval.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/dashboard.js](../frontend/src/js/pages/dashboard.js) | 13033 | Source |
| [frontend/src/js/pages/departments/adminSuperintendent.js](../frontend/src/js/pages/departments/adminSuperintendent.js) | 545 | Source |
| [frontend/src/js/pages/departments/controlRoom.js](../frontend/src/js/pages/departments/controlRoom.js) | 774 | Source |
| [frontend/src/js/pages/departments/maintenanceEngineer.js](../frontend/src/js/pages/departments/maintenanceEngineer.js) | 1946 | Source |
| [frontend/src/js/pages/departments/stationMaster.js](../frontend/src/js/pages/departments/stationMaster.js) | 1152 | Source |
| [frontend/src/js/pages/fuelSaving.js](../frontend/src/js/pages/fuelSaving.js) | 32 | Source |
| [frontend/src/js/pages/kavach.js](../frontend/src/js/pages/kavach.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/liveMap.js](../frontend/src/js/pages/liveMap.js) | 32 | Source |
| [frontend/src/js/pages/login.js](../frontend/src/js/pages/login.js) | 90 | Source |
| [frontend/src/js/pages/notifications.js](../frontend/src/js/pages/notifications.js) | 32 | Source |
| [frontend/src/js/pages/rescheduling.js](../frontend/src/js/pages/rescheduling.js) | 109 | Source |
| [frontend/src/js/pages/settings.js](../frontend/src/js/pages/settings.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/trackSensor.js](../frontend/src/js/pages/trackSensor.js) | 163 | Source |
| [frontend/src/js/pages/trainDetails.js](../frontend/src/js/pages/trainDetails.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/trainList.js](../frontend/src/js/pages/trainList.js) | 0 | Empty scaffold |
| [frontend/src/js/pages/weather.js](../frontend/src/js/pages/weather.js) | 58 | Source |
| [frontend/src/pages/404.html](../frontend/src/pages/404.html) | 18 | Source |
| [frontend/src/pages/analytics.html](../frontend/src/pages/analytics.html) | 138 | Source |
| [frontend/src/pages/cascade-delay.html](../frontend/src/pages/cascade-delay.html) | 695 | Source |
| [frontend/src/pages/conflict-alerts.html](../frontend/src/pages/conflict-alerts.html) | 148 | Source |
| [frontend/src/pages/controller-approval.html](../frontend/src/pages/controller-approval.html) | 18 | Source |
| [frontend/src/pages/dashboard.html](../frontend/src/pages/dashboard.html) | 655 | Source |
| [frontend/src/pages/fuel-saving.html](../frontend/src/pages/fuel-saving.html) | 131 | Source |
| [frontend/src/pages/index.html](../frontend/src/pages/index.html) | 15 | Source |
| [frontend/src/pages/kavach.html](../frontend/src/pages/kavach.html) | 18 | Source |
| [frontend/src/pages/live-map.html](../frontend/src/pages/live-map.html) | 173 | Source |
| [frontend/src/pages/login.html](../frontend/src/pages/login.html) | 313 | Source |
| [frontend/src/pages/notifications.html](../frontend/src/pages/notifications.html) | 146 | Source |
| [frontend/src/pages/rescheduling.html](../frontend/src/pages/rescheduling.html) | 19 | Source |
| [frontend/src/pages/settings.html](../frontend/src/pages/settings.html) | 18 | Source |
| [frontend/src/pages/track-sensor.html](../frontend/src/pages/track-sensor.html) | 260 | Source |
| [frontend/src/pages/train-details.html](../frontend/src/pages/train-details.html) | 18 | Source |
| [frontend/src/pages/train-list.html](../frontend/src/pages/train-list.html) | 19 | Source |
| [frontend/src/pages/weather.html](../frontend/src/pages/weather.html) | 138 | Source |
| [frontend/tailwind.config.js](../frontend/tailwind.config.js) | 124 | Source |
| [ingestion/ai_service.py](../ingestion/ai_service.py) | 177 | Source |
| [ingestion/api_routes.py](../ingestion/api_routes.py) | 2139 | Source |
| [ingestion/eta_service.py](../ingestion/eta_service.py) | 307 | Source |
| [ingestion/gis_extractor.py](../ingestion/gis_extractor.py) | 87 | Source |
| [ingestion/main.py](../ingestion/main.py) | 126 | Source |
| [ingestion/master_loader.py](../ingestion/master_loader.py) | 98 | Source |
| [ingestion/railway_iot_sensors.py](../ingestion/railway_iot_sensors.py) | 238 | Source |
| [ingestion/telemetry_engine.py](../ingestion/telemetry_engine.py) | 295 | Source |
| [ingestion/weather_service.py](../ingestion/weather_service.py) | 141 | Source |
| [presentation/generate_pptx.py](../presentation/generate_pptx.py) | 456 | Source |
| [presentation/index.html](../presentation/index.html) | 316 | Source |
| [presentation/script.js](../presentation/script.js) | 90 | Source |
| [presentation/styles.css](../presentation/styles.css) | 519 | Source |
| [processor/main.py](../processor/main.py) | 332 | Source |
| [rag_engine/app.py](../rag_engine/app.py) | 564 | Source |
| [run_kavach.bat](../run_kavach.bat) | 27 | Source |
| [scenario_engine.py](../scenario_engine.py) | 216 | Source |
| [scratch_test.py](../scratch_test.py) | 17 | Source |
| [scripts/cleanup_snapshots.py](../scripts/cleanup_snapshots.py) | 40 | Source |
| [scripts/clear_cassandra_db.py](../scripts/clear_cassandra_db.py) | 61 | Source |
| [scripts/create-structure.ps1](../scripts/create-structure.ps1) | 88 | Source |
| [scripts/download_railway_tracks.py](../scripts/download_railway_tracks.py) | 77 | Source |
| [scripts/generate_aiml_easy_guide.py](../scripts/generate_aiml_easy_guide.py) | 765 | Source |
| [scripts/generate_aiml_master_pdf.py](../scripts/generate_aiml_master_pdf.py) | 1021 | Source |
| [scripts/generate_aiml_models_pdf.py](../scripts/generate_aiml_models_pdf.py) | 568 | Source |
| [scripts/generate_hackathon_pdfs.py](../scripts/generate_hackathon_pdfs.py) | 496 | Source |
| [scripts/generate_pdf_handbook.py](../scripts/generate_pdf_handbook.py) | 925 | Source |
| [scripts/generate_rich_pdfs.py](../scripts/generate_rich_pdfs.py) | 247 | Source |
| [scripts/ingest_real_datasets.js](../scripts/ingest_real_datasets.js) | 507 | Source |
| [scripts/inspect_cassandra_db.py](../scripts/inspect_cassandra_db.py) | 84 | Source |
| [train_eta_predictor.py](../train_eta_predictor.py) | 226 | Source |
