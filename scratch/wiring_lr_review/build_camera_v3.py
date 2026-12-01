from pathlib import Path
root=Path(__file__).resolve().parents[2]
target=root/'hardware/kavach_camera_test/kavach_camera_test.ino'
target.write_text(r'''#include <Arduino.h>
#include "esp_camera.h"
#include "esp_http_server.h"
#include <WiFi.h>
#include "kavach_wifi_local.h"
#include <WebServer.h>
#include "board_config.h"

// Adapted from Espressif Arduino-ESP32 3.3.12 CameraWebServer.
// AI Thinker/OV2640, one QVGA JPEG buffer; diagnostics stay available if init fails.
const char *ssid = "KAVACH-CAM-TEST";
const char *password = KAVACH_WIFI_PASSWORD;
void startCameraServer();
void setupLedFlash();
extern httpd_handle_t camera_httpd;
extern httpd_handle_t stream_httpd;
WebServer diagnosticServer(80);
bool diagnosticRunning=false, cameraInitialized=false, cameraServersReady=false;
bool hasCameraPsram=false;
esp_err_t cameraInitResult=ESP_FAIL;

String cameraHealthJson() {
  char error[16]; snprintf(error,sizeof(error),"0x%x",static_cast<unsigned>(cameraInitResult));
  String json="{\"firmware\":\"KAVACH CAM V3\",\"camera_ready\":";
  json += cameraInitialized && cameraServersReady ? "true" : "false";
  json += ",\"state\":\"";
  json += !cameraInitialized ? "SENSOR_INIT_FAILED" : !cameraServersReady ? "VIDEO_SERVER_FAILED" : "READY";
  json += "\"";
  json += ",\"camera_initialized\":"; json += cameraInitialized ? "true" : "false";
  json += ",\"stream_server\":"; json += cameraServersReady ? "true" : "false";
  json += ",\"error_code\":\""; json += error;
  json += "\",\"psram\":"; json += hasCameraPsram ? "true" : "false";
  json += ",\"uptime_ms\":"; json += millis(); json += "}";
  return json;
}
static esp_err_t healthHandler(httpd_req_t *req) {
  const String json=cameraHealthJson();
  httpd_resp_set_type(req,"application/json");
  httpd_resp_set_hdr(req,"Access-Control-Allow-Origin","*");
  httpd_resp_set_hdr(req,"Cache-Control","no-store");
  return httpd_resp_send(req,json.c_str(),json.length());
}
void startDiagnosticPage() {
  diagnosticServer.on("/health",HTTP_GET,[](){
    diagnosticServer.sendHeader("Access-Control-Allow-Origin","*");
    diagnosticServer.sendHeader("Cache-Control","no-store");
    diagnosticServer.send(200,"application/json",cameraHealthJson());
  });
  diagnosticServer.on("/",HTTP_GET,[](){
    String html="<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'><title>KAVACH Camera status</title>";
    html += "<main style='font:18px system-ui;max-width:680px;margin:40px auto;padding:16px'><h1>Camera video unavailable</h1>";
    html += "<p>The camera board and its Wi-Fi are running, but the camera sensor/video server is not ready.</p><pre>";
    html += cameraHealthJson();
    html += "</pre><p>Power off before checking the camera 5V/GND wires and ribbon connector. Keep the flash off. Restart after checking.</p>";
    html += "<p>A successful firmware upload does not confirm camera sensor or power health.</p><a href='/health'>Read camera health</a></main>";
    diagnosticServer.send(200,"text/html; charset=utf-8",html);
  });
  diagnosticServer.begin(); diagnosticRunning=true;
}
void setup() {
  Serial.begin(115200); Serial.setDebugOutput(true); Serial.println();
  Serial.println("KAVACH ESP32-CAM V3 - QVGA + BOOT HEALTH");
#if defined(LED_GPIO_NUM)
  pinMode(LED_GPIO_NUM,OUTPUT); digitalWrite(LED_GPIO_NUM,LOW);
#endif
  hasCameraPsram=psramFound();
  Serial.printf("PSRAM: %s | JPEG QVGA 320x240 | one frame buffer | flash OFF\n",hasCameraPsram?"FOUND":"NOT FOUND");
  camera_config_t config={};
  config.ledc_channel=LEDC_CHANNEL_0; config.ledc_timer=LEDC_TIMER_0;
  config.pin_d0=Y2_GPIO_NUM; config.pin_d1=Y3_GPIO_NUM;
  config.pin_d2=Y4_GPIO_NUM; config.pin_d3=Y5_GPIO_NUM;
  config.pin_d4=Y6_GPIO_NUM; config.pin_d5=Y7_GPIO_NUM;
  config.pin_d6=Y8_GPIO_NUM; config.pin_d7=Y9_GPIO_NUM;
  config.pin_xclk=XCLK_GPIO_NUM; config.pin_pclk=PCLK_GPIO_NUM;
  config.pin_vsync=VSYNC_GPIO_NUM; config.pin_href=HREF_GPIO_NUM;
  config.pin_sccb_sda=SIOD_GPIO_NUM; config.pin_sccb_scl=SIOC_GPIO_NUM;
  config.pin_pwdn=PWDN_GPIO_NUM; config.pin_reset=RESET_GPIO_NUM;
  config.xclk_freq_hz=20000000;
  config.frame_size=FRAMESIZE_QVGA; config.pixel_format=PIXFORMAT_JPEG;
  config.grab_mode=CAMERA_GRAB_WHEN_EMPTY;
  config.fb_location=hasCameraPsram?CAMERA_FB_IN_PSRAM:CAMERA_FB_IN_DRAM;
  config.jpeg_quality=15; config.fb_count=1;
  cameraInitResult=esp_camera_init(&config);
  cameraInitialized=cameraInitResult==ESP_OK;
  if(cameraInitialized) {
    sensor_t *sensor=esp_camera_sensor_get();
    if(!sensor) { cameraInitialized=false; cameraInitResult=ESP_FAIL; }
    else {
      Serial.printf("Camera sensor PID: 0x%04x\n",sensor->id.PID);
      if(sensor->id.PID==OV3660_PID) {
        sensor->set_vflip(sensor,1); sensor->set_brightness(sensor,1); sensor->set_saturation(sensor,-2);
      }
    }
  }
  if(!cameraInitialized) Serial.printf("CAMERA INIT FAILED: 0x%x; Wi-Fi diagnostic page will still start.\n",static_cast<unsigned>(cameraInitResult));

  WiFi.mode(WIFI_AP);
  const IPAddress address(192,168,4,1),subnet(255,255,255,0);
  if(!WiFi.softAPConfig(address,address,subnet) || !WiFi.softAP(ssid,password,1,false,4)) {
    Serial.println("CAMERA AP FAILED: check stable 5V/power and reset. No web page available.");
    return;
  }
  WiFi.setSleep(false);
  if(cameraInitialized) {
#if defined(LED_GPIO_NUM)
    setupLedFlash();
#endif
    startCameraServer();
    cameraServersReady=camera_httpd!=nullptr && stream_httpd!=nullptr;
    if(camera_httpd) {
      httpd_uri_t health={}; health.uri="/health"; health.method=HTTP_GET;
      health.handler=healthHandler;
      const esp_err_t routeResult=httpd_register_uri_handler(camera_httpd,&health);
      if(routeResult!=ESP_OK) Serial.printf("Camera health route failed: 0x%x\n",static_cast<unsigned>(routeResult));
    } else startDiagnosticPage();
  } else startDiagnosticPage();
  Serial.printf("CAMERA WIFI: %s | password: %s\n",ssid,password);
  Serial.println("CAMERA PAGE: http://192.168.4.1/ | HEALTH: http://192.168.4.1/health");
  Serial.println(cameraServersReady?"CAMERA READY: video stream http://192.168.4.1:81/stream":"CAMERA NOT READY: open the diagnostic page; check error, power and ribbon.");
  Serial.println(cameraHealthJson());
}
void loop() {
  if(diagnosticRunning) diagnosticServer.handleClient();
  delay(2);
}
''',encoding='utf-8')
print(target)
