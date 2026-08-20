import React, { useState, useEffect } from 'react';
import { X, Mic, Volume2, Sliders, CheckCircle2, ShieldCheck, Play, Sparkles } from 'lucide-react';
import { AudioDeviceConfig, Language } from '../types';
import { AudioLevelMeter } from '../lib/audioMeter';
import { GameVoiceEngine } from '../lib/webrtc';
import { translations } from '../lib/i18n';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AudioDeviceConfig;
  onSaveConfig: (config: AudioDeviceConfig) => void;
  currentLanguage: Language;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  currentLanguage,
}) => {
  const t = translations[currentLanguage];
  const [currentConfig, setCurrentConfig] = useState<AudioDeviceConfig>(config);
  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [supportsSinkId, setSupportsSinkId] = useState(false);

  // Live mic test
  const [testStream, setTestStream] = useState<MediaStream | null>(null);
  const [testLevel, setTestLevel] = useState(0);
  const [isTestSpeaking, setIsTestSpeaking] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);

  // Speaker sound test
  const [isPlayingSpeakerTest, setIsPlayingSpeakerTest] = useState(false);

  useEffect(() => {
    setCurrentConfig(config);
  }, [config]);

  useEffect(() => {
    if (!isOpen) {
      stopMicTest();
      return;
    }

    // Check sinkId support
    if (typeof HTMLAudioElement !== 'undefined' && 'setSinkId' in HTMLAudioElement.prototype) {
      setSupportsSinkId(true);
    }

    // Enumerate audio input & output devices
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devs) => {
        setInputDevices(devs.filter((d) => d.kind === 'audioinput'));
        setOutputDevices(devs.filter((d) => d.kind === 'audiooutput'));
      }).catch((err) => {
        console.warn('Cannot enumerate devices:', err);
      });
    }

    return () => {
      stopMicTest();
    };
  }, [isOpen]);

  const startMicTest = async () => {
    try {
      setIsTestingMic(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: currentConfig.selectedDeviceId !== 'default' ? { exact: currentConfig.selectedDeviceId } : undefined,
          echoCancellation: currentConfig.echoCancellation,
          noiseSuppression: currentConfig.noiseSuppression,
          autoGainControl: currentConfig.autoGainControl,
        },
        video: false,
      });
      setTestStream(stream);

      const meter = new AudioLevelMeter(currentConfig.micSensitivity);
      meter.start(stream, (level, speaking) => {
        setTestLevel(level);
        setIsTestSpeaking(speaking);
      });
    } catch (e) {
      console.error('Failed to start mic test:', e);
      setIsTestingMic(false);
    }
  };

  const stopMicTest = () => {
    if (testStream) {
      testStream.getTracks().forEach((t) => t.stop());
      setTestStream(null);
    }
    setIsTestingMic(false);
    setTestLevel(0);
    setIsTestSpeaking(false);
  };

  const handleTestSpeaker = async () => {
    if (isPlayingSpeakerTest) return;
    setIsPlayingSpeakerTest(true);
    await GameVoiceEngine.playSpeakerTest(currentConfig.selectedOutputDeviceId);
    setTimeout(() => {
      setIsPlayingSpeakerTest(false);
    }, 1200);
  };

  const handleSave = () => {
    stopMicTest();
    onSaveConfig(currentConfig);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{t.audioSettingsTitle}</h2>
              <p className="text-xs text-slate-400">{t.audioSettingsSubtitle}</p>
            </div>
          </div>
          <button
            id="close-audio-settings-modal-btn"
            onClick={() => {
              stopMicTest();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Input Device Selection (Microphone) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              {t.inputDeviceLabel}
            </label>
            <select
              id="audio-input-device-select"
              value={currentConfig.selectedDeviceId}
              onChange={(e) => {
                const newId = e.target.value;
                setCurrentConfig((prev) => ({ ...prev, selectedDeviceId: newId }));
              }}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            >
              <option value="default">{t.defaultMicrophone}</option>
              {inputDevices.map((device, idx) => (
                <option key={device.deviceId || idx} value={device.deviceId}>
                  {device.label || `Microphone ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          {/* Output Device Selection (Speakers / Headphones) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              {t.outputDeviceLabel}
            </label>
            <select
              id="audio-output-device-select"
              value={currentConfig.selectedOutputDeviceId || 'default'}
              disabled={!supportsSinkId && outputDevices.length === 0}
              onChange={(e) => {
                const newId = e.target.value;
                setCurrentConfig((prev) => ({ ...prev, selectedOutputDeviceId: newId }));
              }}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors disabled:opacity-60"
            >
              <option value="default">{t.defaultSpeaker}</option>
              {outputDevices.map((device, idx) => (
                <option key={device.deviceId || idx} value={device.deviceId}>
                  {device.label || `Speaker ${idx + 1}`}
                </option>
              ))}
            </select>
            {!supportsSinkId && outputDevices.length === 0 && (
              <p className="text-[11px] text-slate-400 italic">
                {t.speakerNotSupported}
              </p>
            )}
          </div>

          {/* Speaker Sound Diagnostic Test */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-400" /> {t.speakerTest}
              </span>
              <button
                id="test-speakers-btn"
                type="button"
                onClick={handleTestSpeaker}
                disabled={isPlayingSpeakerTest}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
              >
                {isPlayingSpeakerTest ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                    <span>{t.testingSpeakerBtn}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.testSpeakerBtn}</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              {isPlayingSpeakerTest ? t.speakerStatusPlaying : t.speakerStatusQuiet}
            </p>
          </div>

          {/* Live Mic Test Meter */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Mic className="w-4 h-4 text-emerald-400" /> {t.micLiveTest}
              </span>
              <button
                id="toggle-mic-test-btn"
                type="button"
                onClick={isTestingMic ? stopMicTest : startMicTest}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  isTestingMic
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                }`}
              >
                {isTestingMic ? t.stopMicTestBtn : t.testMicBtn}
              </button>
            </div>

            {/* Level Bar */}
            <div className="space-y-1.5">
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden relative">
                <div
                  className={`h-full transition-all duration-75 rounded-full ${
                    isTestSpeaking
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300 shadow-md shadow-emerald-500/50'
                      : 'bg-slate-600'
                  }`}
                  style={{ width: `${testLevel}%` }}
                />
                {/* Sensitivity threshold indicator line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-amber-400 shadow-sm"
                  style={{ left: `${currentConfig.micSensitivity}%` }}
                  title={`Voice Threshold (${currentConfig.micSensitivity}%)`}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>0%</span>
                <span className={isTestSpeaking ? 'text-emerald-400 font-bold' : ''}>
                  {isTestingMic ? (isTestSpeaking ? t.speakingLabel : t.quietLabel) : t.clickTestPrompt}
                </span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Voice Threshold Sensitivity Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {t.voiceThresholdLabel}
              </label>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {currentConfig.micSensitivity}%
              </span>
            </div>
            <input
              id="mic-sensitivity-slider"
              type="range"
              min="5"
              max="80"
              value={currentConfig.micSensitivity}
              onChange={(e) =>
                setCurrentConfig((prev) => ({
                  ...prev,
                  micSensitivity: Number(e.target.value),
                }))
              }
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <p className="text-[11px] text-slate-400">
              {t.voiceThresholdDesc}
            </p>
          </div>

          {/* Audio Enhancements Toggles */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
              {t.audioEnhancementsTitle}
            </span>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <div className="space-y-0.5">
                <span className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> {t.noiseSuppression}
                </span>
                <p className="text-xs text-slate-400">{t.noiseSuppressionDesc}</p>
              </div>
              <input
                id="noise-suppression-toggle"
                type="checkbox"
                checked={currentConfig.noiseSuppression}
                onChange={(e) =>
                  setCurrentConfig((prev) => ({ ...prev, noiseSuppression: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-950"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <div className="space-y-0.5">
                <span className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-emerald-400" /> {t.echoCancellation}
                </span>
                <p className="text-xs text-slate-400">{t.echoCancellationDesc}</p>
              </div>
              <input
                id="echo-cancellation-toggle"
                type="checkbox"
                checked={currentConfig.echoCancellation}
                onChange={(e) =>
                  setCurrentConfig((prev) => ({ ...prev, echoCancellation: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-950"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            id="cancel-audio-settings-btn"
            type="button"
            onClick={() => {
              stopMicTest();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {t.cancelBtn}
          </button>
          <button
            id="save-audio-settings-btn"
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" /> {t.saveSettingsBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
