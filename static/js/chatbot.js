/**
 * MedAssist AI — Chatbot Frontend
 * Handles chat UI and communication with the chatbot API
 */

var sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

async function sendMessage() {
  var input = document.getElementById('chatInput');
  var message = input.value.trim();
  if (!message) return;

  // Add user message to chat
  appendMessage('user', message);
  input.value = '';
  input.focus();

  // Show typing indicator
  var typingId = showTypingIndicator();

  try {
    var res = await fetch('/api/chatbot/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message, session_id: sessionId })
    });
    var data = await res.json();

    removeTypingIndicator(typingId);

    if (data.status === 'success') {
      appendMessage('bot', data.response);
    } else {
      appendMessage('bot', '❌ Sorry, something went wrong. Please try again.');
    }
  } catch (err) {
    removeTypingIndicator(typingId);
    appendMessage('bot', '❌ Network error. Please check your connection and try again.');
  }
}

function appendMessage(role, text) {
  var container = document.getElementById('chatMessages');
  var msgDiv = document.createElement('div');
  msgDiv.className = 'chat-message ' + role;

  var avatarDiv = document.createElement('div');
  avatarDiv.className = 'chat-avatar';
  avatarDiv.textContent = role === 'bot' ? '🤖' : '👤';

  var bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'chat-bubble';
  // Convert markdown-like bold (**text**) and newlines to HTML
  var html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
  bubbleDiv.innerHTML = html;

  msgDiv.appendChild(avatarDiv);
  msgDiv.appendChild(bubbleDiv);
  container.appendChild(msgDiv);

  // Scroll to bottom
  container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
  var container = document.getElementById('chatMessages');
  var typingDiv = document.createElement('div');
  typingDiv.className = 'chat-message bot';
  typingDiv.id = 'typing-indicator';

  var avatarDiv = document.createElement('div');
  avatarDiv.className = 'chat-avatar';
  avatarDiv.textContent = '🤖';

  var bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'chat-bubble';
  bubbleDiv.innerHTML = '<span class="loading-dots">Thinking</span>';

  typingDiv.appendChild(avatarDiv);
  typingDiv.appendChild(bubbleDiv);
  container.appendChild(typingDiv);
  container.scrollTop = container.scrollHeight;

  return 'typing-indicator';
}

function removeTypingIndicator(id) {
  var el = document.getElementById(id);
  if (el) el.remove();
}

// Quick action buttons
function sendQuickMessage(text) {
  document.getElementById('chatInput').value = text;
  sendMessage();
}
