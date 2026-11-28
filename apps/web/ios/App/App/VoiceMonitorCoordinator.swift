import Foundation
import AVFoundation
import Speech
import CoreLocation

protocol VoiceMonitorCoordinatorDelegate: AnyObject {
    func voiceEvent(_ name: String, body: [String: Any])
}

final class VoiceMonitorCoordinator: NSObject, CLLocationManagerDelegate, SFSpeechRecognizerDelegate {
    static let shared = VoiceMonitorCoordinator()
    weak var delegate: VoiceMonitorCoordinatorDelegate?

    private let audioEngine = AVAudioEngine()
    private var speechRecognizer: SFSpeechRecognizer?
    private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
    private var recognitionTask: SFSpeechRecognitionTask?
    private let locationManager = CLLocationManager()
    private var lastLocation: CLLocation?
    private var phrase = "socorro"
    private var locale = "pt-BR"
    private var userId = ""
    private var endpoint = ""
    private var accessToken = ""
    private var sessionId = ""
    private var isMonitoring = false
    private var detectionSent = false
    private var restartWorkItem: DispatchWorkItem?

    private override init() {
        super.init()
        locationManager.delegate = self
        locationManager.desiredAccuracy = kCLLocationAccuracyBest
        locationManager.distanceFilter = 10
    }

    func configure(options: [String: Any]) {
        phrase = (options["phrase"] as? String ?? "socorro").trimmingCharacters(in: .whitespacesAndNewlines)
        locale = options["locale"] as? String ?? "pt-BR"
        userId = options["userId"] as? String ?? ""
        endpoint = options["emergencyEndpoint"] as? String ?? ""
        accessToken = options["accessToken"] as? String ?? ""
        sessionId = options["sessionId"] as? String ?? ""
    }

    func requestPermissions(completion: @escaping ([String: String]) -> Void) {
        AVAudioSession.sharedInstance().requestRecordPermission { microphoneGranted in
            SFSpeechRecognizer.requestAuthorization { speechStatus in
                DispatchQueue.main.async {
                    let locationStatus = CLLocationManager.authorizationStatus()
                    let location = (locationStatus == .authorizedAlways || locationStatus == .authorizedWhenInUse) ? "granted" : "denied"
                    completion([
                        "microphone": microphoneGranted ? "granted" : "denied",
                        "speech": speechStatus == .authorized ? "granted" : "denied",
                        "location": location
                    ])
                    if location == "denied" { self.locationManager.requestWhenInUseAuthorization() }
                }
            }
        }
    }

    func start() throws {
        guard !phrase.isEmpty, !userId.isEmpty, !endpoint.isEmpty, !accessToken.isEmpty else { throw NSError(domain: "VoiceEmergency", code: 1, userInfo: [NSLocalizedDescriptionKey: "Configuração nativa incompleta"]) }
        guard AVAudioSession.sharedInstance().recordPermission == .granted else { throw NSError(domain: "VoiceEmergency", code: 2, userInfo: [NSLocalizedDescriptionKey: "Permissão de microfone não concedida"]) }
        guard SFSpeechRecognizer.authorizationStatus() == .authorized else { throw NSError(domain: "VoiceEmergency", code: 3, userInfo: [NSLocalizedDescriptionKey: "Permissão de reconhecimento de voz não concedida"]) }

        isMonitoring = true
        detectionSent = false
        configureAudioSession()
        locationManager.startUpdatingLocation()
        startRecognition()
        emit("voiceStateChanged", ["state": "monitoring", "reason": "native_ios_started"])
    }

    func stop() {
        isMonitoring = false
        restartWorkItem?.cancel()
        restartWorkItem = nil
        recognitionTask?.cancel()
        recognitionTask = nil
        recognitionRequest = nil
        if audioEngine.isRunning { audioEngine.stop() }
        audioEngine.inputNode.removeTap(onBus: 0)
        locationManager.stopUpdatingLocation()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        emit("voiceStateChanged", ["state": "stopped", "reason": "native_ios_stopped"])
    }

    func status() -> [String: Any] {
        [
            "state": isMonitoring ? "monitoring" : "stopped",
            "microphone": AVAudioSession.sharedInstance().recordPermission == .granted,
            "location": CLLocationManager.authorizationStatus() == .authorizedAlways || CLLocationManager.authorizationStatus() == .authorizedWhenInUse,
            "lastDetectionAt": UserDefaults.standard.string(forKey: "suse.voice.lastDetectionAt") ?? ""
        ]
    }

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.record, mode: .measurement, options: [.allowBluetooth, .allowBluetoothA2DP])
        try? session.setActive(true, options: .notifyOthersOnDeactivation)
    }

    private func startRecognition() {
        guard isMonitoring else { return }
        recognitionTask?.cancel()
        recognitionTask = nil
        let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale))
        speechRecognizer = recognizer
        recognizer?.delegate = self
        guard let recognizer, recognizer.isAvailable else {
            emit("voiceStateChanged", ["state": "error", "reason": "native_speech_unavailable"])
            scheduleRestart(after: 2)
            return
        }
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.requiresOnDeviceRecognition = false
        recognitionRequest = request
        let input = audioEngine.inputNode
        input.removeTap(onBus: 0)
        let format = input.outputFormat(forBus: 0)
        input.installTap(onBus: 0, bufferSize: 2048, format: format) { [weak self] buffer, _ in
            self?.recognitionRequest?.append(buffer)
        }
        audioEngine.prepare()
        do {
            try audioEngine.start()
            recognitionTask = recognizer.recognitionTask(with: request) { [weak self] result, error in
                guard let self else { return }
                if let result {
                    let text = result.bestTranscription.formattedString
                    self.emit("voiceTranscript", ["text": text])
                    if !self.detectionSent && self.matchesPhrase(text) {
                        self.detectionSent = true
                        UserDefaults.standard.set(ISO8601DateFormatter().string(from: Date()), forKey: "suse.voice.lastDetectionAt")
                        self.emit("voiceStateChanged", ["state": "confirmed", "reason": "secret_phrase_detected"])
                        self.deliverEmergency()
                    }
                    if result.isFinal { self.scheduleRestart(after: 0.4) }
                } else if error != nil {
                    self.scheduleRestart(after: 0.8)
                }
            }
            emit("voiceStateChanged", ["state": "listening", "reason": "recognition_started"])
        } catch {
            emit("voiceStateChanged", ["state": "error", "reason": "audio_engine_start_failed"])
            scheduleRestart(after: 1.5)
        }
    }

    private func scheduleRestart(after seconds: TimeInterval) {
        guard isMonitoring, !detectionSent else { return }
        restartWorkItem?.cancel()
        let work = DispatchWorkItem { [weak self] in self?.startRecognition() }
        restartWorkItem = work
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: work)
    }

    private func normalized(_ value: String) -> String {
        value.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .replacingOccurrences(of: "[^a-zA-Z0-9\\s]", with: " ", options: .regularExpression)
            .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func matchesPhrase(_ text: String) -> Bool {
        let target = normalized(phrase)
        let source = normalized(text)
        guard !target.isEmpty else { return false }
        if source.contains(target) { return true }
        let targetWords = target.split(separator: " ").map(String.init)
        let words = source.split(separator: " ").map(String.init)
        guard words.count >= targetWords.count else { return false }
        for index in 0...(words.count - targetWords.count) {
            let candidate = words[index..<(index + targetWords.count)].joined(separator: " ")
            if similarity(candidate, target) >= 0.85 { return true }
        }
        return false
    }

    private func similarity(_ lhs: String, _ rhs: String) -> Double {
        if lhs == rhs { return 1 }
        let a = Array(lhs), b = Array(rhs)
        var row = Array(0...b.count)
        for i in 1...a.count {
            var next = [i]
            for j in 1...b.count {
                next.append(min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1)))
            }
            row = next
        }
        return 1 - Double(row[b.count]) / Double(max(a.count, b.count))
    }

    private func deliverEmergency() {
        guard let url = URL(string: endpoint) else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        request.setValue(accessToken, forHTTPHeaderField: "apikey")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let eventId = UUID().uuidString
        request.setValue(eventId, forHTTPHeaderField: "X-SUSE-Client-Event-Id")
        let coordinate = lastLocation?.coordinate
        let body: [String: Any] = [
            "trigger_type": "voice",
            "latitude": coordinate?.latitude ?? -15.793889,
            "longitude": coordinate?.longitude ?? -47.882778,
            "accuracy": lastLocation?.horizontalAccuracy ?? 0,
            "notes": "Acionado por frase de emergência nativa",
            "client_event_id": eventId,
            "detector_version": "ios-speech-native-1"
        ]
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        URLSession.shared.dataTask(with: request) { [weak self] data, response, error in
            var event: [String: Any] = ["status": error == nil ? "sent" : "failed", "clientEventId": eventId, "reason": error?.localizedDescription ?? "COMANDO_VOZ_FRASE_SECRETA"]
            if let data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let alert = json["alert"] as? [String: Any], let alertId = alert["id"] { event["alertId"] = alertId }
            self?.emit("emergencyDetected", event)
            self?.emit("deliveryChanged", event)
        }.resume()
    }

    private func emit(_ name: String, _ body: [String: Any]) {
        DispatchQueue.main.async { [weak self] in self?.delegate?.voiceEvent(name, body: body) }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) { lastLocation = locations.last }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { }
    func speechRecognizer(_ speechRecognizer: SFSpeechRecognizer, availabilityDidChange available: Bool) { if !available { emit("voiceStateChanged", ["state": "error", "reason": "native_speech_unavailable"]) } }
}
