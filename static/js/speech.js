/**
 * MedAssist AI — Speech-to-Text Module
 * Uses the browser's Web Speech API for real-time transcription
 */

var recognition = null;
var isRecording = false;
var finalTranscript = '';

function initSpeechRecognition() {
  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    document.getElementById('recordingStatus').textContent =
      '⚠️ Speech recognition not supported. Please use Chrome or Edge and type the transcript manually.';
    document.getElementById('micButton').disabled = true;
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-IN';
  recognition.maxAlternatives = 1;

  recognition.onstart = function () {
    isRecording = true;
    document.getElementById('micButton').classList.add('recording');
    document.getElementById('micButton').innerHTML = '⏹️';
    document.getElementById('recordingStatus').textContent = '🔴 Recording... Speak now';
    document.getElementById('recordingStatus').classList.add('active');
    document.getElementById('speechStatus').textContent = 'Recording';
    document.getElementById('speechStatus').className = 'badge badge-danger';
  };

  recognition.onresult = function (event) {
    var interimTranscript = '';
    for (var i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript + ' ';
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    var box = document.getElementById('transcriptBox');
    box.innerHTML = finalTranscript + '<span style="color:var(--text-muted);font-style:italic;">' + interimTranscript + '</span>';
    box.scrollTop = box.scrollHeight;
  };

  recognition.onerror = function (event) {
    console.error('Speech error:', event.error);
    if (event.error === 'not-allowed') {
      document.getElementById('recordingStatus').textContent =
        '⚠️ Microphone access denied. Please allow microphone permissions.';
    } else if (event.error !== 'aborted') {
      document.getElementById('recordingStatus').textContent =
        '⚠️ Error: ' + event.error + '. Try again.';
    }
    stopRecording();
  };

  recognition.onend = function () {
    if (isRecording) {
      // Auto-restart if still recording (continuous mode workaround)
      try { recognition.start(); } catch(e) {}
    }
  };
}

function toggleRecording() {
  if (!recognition) {
    initSpeechRecognition();
  }
  if (!recognition) return;

  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  // Clear previous transcript placeholder
  var box = document.getElementById('transcriptBox');
  if (box.textContent.trim() === 'Transcript will appear here as you speak...') {
    box.textContent = '';
    finalTranscript = '';
  }

  try {
    recognition.start();
  } catch (e) {
    // Already started
    recognition.stop();
    setTimeout(function() { recognition.start(); }, 200);
  }
}

function stopRecording() {
  isRecording = false;
  if (recognition) {
    try { recognition.stop(); } catch(e) {}
  }
  document.getElementById('micButton').classList.remove('recording');
  document.getElementById('micButton').innerHTML = '🎙️';
  document.getElementById('recordingStatus').textContent = 'Recording stopped. Click to record again.';
  document.getElementById('recordingStatus').classList.remove('active');
  document.getElementById('speechStatus').textContent = 'Ready';
  document.getElementById('speechStatus').className = 'badge badge-primary';
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  initSpeechRecognition();
});
