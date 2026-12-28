$(function(){
  'use strict';
  var quoteOutput = document.querySelector("#quoteOutput");
  var generateButton = document.querySelector("#generateButton");
  var twitterButton = document.querySelector("#twitterButton");
  var cursor = document.querySelector("#cursor");
  var history = document.querySelector("#quoteHistory");
  var terminal = document.querySelector("#text-area");
  var command = document.querySelector("#command");
  var currentQuote;
  var generation = 0;
  var tweetQuote;
  var loadingTimer;
  var typingTimer;

  twitterButton.addEventListener("click", function(event) {
    if (event) event.preventDefault();
    if (tweetQuote === undefined) {
      if (loadingTimer === undefined) quoteOutput.textContent = 'Generate a quote first (R).';
    } else {
      var postURL = "https://x.com/intent/post?text=" + tweetQuote;
      window.open(postURL,
                  'Post this quote!',
                  'resizable,height=360,width=500');
      return false;
    }
  });

  function typeWrite(data) {
    var quote = data[0].quote;
    var character = data[0].character;
    var attribution = '-' + character;
    var index = 0;

    currentQuote = quote + '\n' + attribution;
    quoteOutput.textContent = '\n';

    function typeChar() {
      if (index < quote.length) {
        var char = quote[index];
        quoteOutput.textContent += char;
        scrollToLatest();
        index++;

        var delay = Math.floor(Math.random() * 50) + 30; // 30–80ms base
        if ('.!?,'.indexOf(char) !== -1) {
          delay += 200; // pause after punctuation
        }
        typingTimer = setTimeout(typeChar, delay);
      } else {
        // Quote done — pause then type attribution
        typingTimer = setTimeout(function() {
          quoteOutput.textContent += '\n';
          var attrIndex = 0;
          function typeAttr() {
            if (attrIndex < attribution.length) {
              quoteOutput.textContent += attribution[attrIndex];
              scrollToLatest();
              attrIndex++;
              var delay = Math.floor(Math.random() * 50) + 30;
              typingTimer = setTimeout(typeAttr, delay);
            } else {
              showTweetButton();
            }
          }
          typeAttr();
        }, 400);
      }
    }

    typeChar();
  }
  
  function tweetifyQuote(data) {
    var quote = encodeURI(data[0].quote + "\n\n-" + data[0].character);
    return quote;
  }
  
  function showTweetButton() {
    $( twitterButton ).fadeIn(2000);
  }
  
  function scrollToLatest() {
    terminal.scrollTop = terminal.scrollHeight;
  }

  function clearTerminal() {
    generation++;
    stopLoading();
    if (typingTimer !== undefined) clearTimeout(typingTimer);
    history.textContent = '';
    quoteOutput.textContent = '';
    command.value = '';
    currentQuote = tweetQuote = undefined;
    $(twitterButton).stop(true, true).hide();
  }

  function stopLoading() {
    if (loadingTimer !== undefined) clearInterval(loadingTimer);
    loadingTimer = undefined;
  }

  function showLoadError() {
    stopLoading();
    quoteOutput.textContent = 'Could not load a quote. Please try again.';
  }

  generateButton.addEventListener("click", function() {
    if (loadingTimer !== undefined) return;

    var request = ++generation;
    if (typingTimer !== undefined) clearTimeout(typingTimer);
    if (currentQuote) {
      // Save the complete quote even when the typewriter was interrupted.
      var entry = document.createElement('p');
      entry.textContent = currentQuote;
      history.appendChild(entry);
      currentQuote = undefined;
    }
    quoteOutput.textContent = 'Generating quote';
    scrollToLatest();
    loadingTimer = setInterval(function() {
      quoteOutput.textContent += '.';
    }, 1000);

    $.ajax({
      url: "quotes.json",
      type: "GET",
      dataType: "json",
      error: function() {
        if (request === generation) showLoadError();
      },
      success: function(data) {
        if (request !== generation) return;
        if (!Array.isArray(data) || !data.length) return showLoadError();
        stopLoading();
        var randomIndex = Math.floor(Math.random() * data.length);
        var quote = [data[randomIndex]];
        tweetQuote = tweetifyQuote(quote);
        typeWrite(quote);
      }
    });
  });

  //Cursor blink function
  setInterval(function() {
    cursor.classList.toggle("cursorOn");
  },
  950);

  function runCommand(value) {
    switch (value.toLowerCase().trim()) {
      case 'generate': case 'r': generateButton.click(); break;
      case 'post': case 'tweet': case 'p': case 't': twitterButton.click(); break;
      case 'clear': clearTerminal(); break;
    }
  }

  command.addEventListener('keydown', function(event) {
    if (event.key === 'Enter' && !event.isComposing) {
      runCommand(command.value);
      command.value = '';
      command.blur();
    }
  });

  document.querySelector('body').addEventListener('keydown', function(event) {
    if (event.target === command || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat || event.isComposing) return;
    var key = event.key.toLowerCase();
    if (key === 'c') {
      event.preventDefault();
      command.focus();
      command.value = key;
    } else {
      runCommand(key);
    }
  });
}); // document.ready()
