document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const chatContainer = document.getElementById("chat-container");
  const sendButton = document.getElementById("send-button");
  const typingIndicator = document.getElementById("typing-indicator");

  let isWaiting = false;

  // Add welcome message
  setTimeout(() => {
    addMessage("Hello! How can I assist you today?", "bot");
  }, 500);

  // Auto-focus input on page load
  userInput.focus();

  // Handle form submission
  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isWaiting) return;

    const userMessage = userInput.value.trim();
    if (!userMessage) return;

    // Display user's message
    addMessage(userMessage, "user");

    // Clear and disable input
    userInput.value = "";
    userInput.disabled = true;
    sendButton.disabled = true;

    // Show typing indicator
    showTyping();
    isWaiting = true;

    try {
      // Simulate network/API delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Groq API endpoint with provided API key
      const apiKey = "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";
      const response = await fetchWithRetry(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "llama3-8b-8192",
            messages: [
              {
                role: "user",
                content: userMessage,
              },
            ],
            max_tokens: 4096, // Increased to allow longer responses
            temperature: 0.7,
          }),
        },
        3,
        1000
      );

      const data = await response.json();

      // Log the full response for debugging
      console.log("API Response:", JSON.stringify(data, null, 2));

      // Check for truncation or incomplete response
      let botReply = data.choices?.[0]?.message?.content;
      if (!botReply) {
        throw new Error("No valid response content received from the API.");
      }

      // Check if response is truncated
      if (data.choices?.[0]?.finish_reason === "length") {
        botReply += " [Response truncated due to length limit. Please ask for continuation.]";
      }

      // Additional delay for realism
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Hide typing indicator and display bot reply
      hideTyping();
      addMessage(botReply, "bot");
    } catch (error) {
      hideTyping();
      console.error("Error details:", error.message);
      addMessage(`Oops! Something went wrong: ${error.message}. Please try again later.`, "bot");
    }

    // Re-enable input and button
    isWaiting = false;
    userInput.disabled = false;
    sendButton.disabled = false;
    userInput.focus();
  });

  /**
   * Fetch with retry mechanism
   * @param {string} url - API endpoint
   * @param {object} options - Fetch options
   * @param {number} retries - Number of retries
   * @param {number} delay - Delay between retries in ms
   */
  async function fetchWithRetry(url, options, retries = 3, delay = 1000) {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, options);
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`HTTP error! Status: ${response.status}, Message: ${errorText}`);
        }
        return response;
      } catch (error) {
        if (i < retries - 1) {
          console.log(`Retrying (${i + 1}/${retries})...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw error;
      }
    }
  }

  /**
   * Adds a message bubble to the chat.
   * @param {string} text - Message text
   * @param {string} sender - 'user' or 'bot'
   */
  function addMessage(text, sender) {
    const messageEl = document.createElement("div");
    messageEl.classList.add("message", sender + "-message");
    messageEl.textContent = text;

    // Accessibility attributes
    messageEl.setAttribute("role", "article");
    if (sender === "user") {
      messageEl.setAttribute("aria-label", "You said: " + text);
    } else {
      messageEl.setAttribute("aria-label", "Bot said: " + text);
    }

    // Add with fade-in effect
    messageEl.style.opacity = "0";
    chatContainer.appendChild(messageEl);

    // Trigger reflow for animation
    void messageEl.offsetWidth;

    // Fade in
    messageEl.style.transition = "opacity 0.3s ease";
    messageEl.style.opacity = "1";

    // Scroll to the bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  // Show typing indicator
  function showTyping() {
    typingIndicator.classList.remove("hidden");
  }

  // Hide typing indicator
  function hideTyping() {
    typingIndicator.classList.add("hidden");
  }

  // Add input event listener to enable/disable send button
  userInput.addEventListener("input", () => {
    sendButton.disabled = userInput.value.trim() === "";
  });
});
