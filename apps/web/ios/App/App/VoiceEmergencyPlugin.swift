import Foundation
import Capacitor

@objc(VoiceEmergencyPlugin)
public class VoiceEmergencyPlugin: CAPPlugin, VoiceMonitorCoordinatorDelegate {
    private let coordinator = VoiceMonitorCoordinator.shared

    public override func load() {
        super.load()
        coordinator.delegate = self
    }

    @objc func requestPermissions(_ call: CAPPluginCall) {
        coordinator.requestPermissions { result in
            var object = JSObject()
            result.forEach { object[$0.key] = $0.value }
            call.resolve(object)
        }
    }

    @objc func configure(_ call: CAPPluginCall) {
        coordinator.configure(options: call.options)
        call.resolve()
    }

    @objc func startMonitoring(_ call: CAPPluginCall) {
        do {
            try coordinator.start()
            call.resolve(["state": "monitoring", "native": true])
        } catch {
            call.reject(error.localizedDescription)
        }
    }

    @objc func stopMonitoring(_ call: CAPPluginCall) {
        coordinator.stop()
        call.resolve(["state": "stopped"])
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        call.resolve(coordinator.status())
    }

    func voiceEvent(_ name: String, body: [String: Any]) {
        notifyListeners(name, data: body, retainUntilConsumed: true)
    }
}
