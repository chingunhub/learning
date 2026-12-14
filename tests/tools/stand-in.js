// Injected only in the isolated Playwright context. No microphone permissions.
(() => {
  if (Object.hasOwn(window, 'testCall')) return;
  const counters = { opened: 0, closed: 0, stopped: 0, enabled: true };
  Object.defineProperty(window, 'testCall', { configurable: true, value: counters });
  const track = {
    stop() {
      counters.stopped++;
    },
    set enabled(v) {
      counters.enabled = v;
    },
    get enabled() {
      return counters.enabled;
    },
  };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: async () => stream },
  });
  class Connection {
    events = { onmessage: (_message) => {} };
    localDescription;
    get iceGatheringState() {
      return 'complete';
    }
    constructor() {
      counters.opened++;
    }
    addTrack() {}
    createDataChannel() {
      return this.events;
    }
    createOffer() {
      return { sdp: 'offer' };
    }
    setLocalDescription(desc) {
      this.localDescription = desc;
    }
    setRemoteDescription() {
      this.events.onmessage({ data: JSON.stringify({ type: 'session.started' }) });
    }
    close() {
      counters.closed++;
    }
  }
  Object.defineProperty(window, 'RTCPeerConnection', { configurable: true, value: Connection });
})();
