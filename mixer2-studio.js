	function allowDrop(ev) {
		ev.preventDefault();
	}
	
	(function(w) {
		w.URLSearchParams = w.URLSearchParams || function(searchString) {
			var self = this;
			searchString = searchString.replace("??", "?");
			self.searchString = searchString;
			self.get = function(name) {
				var results = new RegExp('[\?&]' + name + '=([^&#]*)').exec(self.searchString);
				if (results == null) {
					return null;
				} else {
					return decodeURI(results[1]) || 0;
				}
			};
		};

	})(window);
	
	function errorlog(e,a=null,b=null){
		console.error(e);
	}
	function warnlog(msg){
		console.warn(msg);
	}
	function log(msg) {
		try {
			const stack = new Error().stack;
			const callerLine = stack.split("\n")[2]; // Get the second line of the stack trace
			const lineMatch = callerLine.match(/:(\d+)(?::\d+)?(?:\)?$)/); // More flexible regex
			const lineNumber = lineMatch ? lineMatch[1] : "unknown";
			console.log(msg, "Line: " + lineNumber);
		} catch (e) {
			console.log(msg, "Line: unknown"); // Fallback if anything fails
		}
	}
	
	function getById(id){
		var ele = document.getElementById(id);
		if (!ele){
			warnlog(id+" not found.");
			return document.createElement("span");
		} else {
			return ele;
		}
	}
	
	
	function toggleChat(){
		document.getElementById("chatModule").classList.toggle("fadeout");
		document.getElementById("chatModuleButton").classList.toggle("hidden");
		if (document.getElementById("chatModule").classList.contains("fadeout")){
			document.documentElement.style.setProperty('--chat-width', "0px");
		} else {
			document.documentElement.style.setProperty('--chat-width', "450px");
		}
	}
	
	function sanitizeRoomName(roomid) {
		if (!roomid){
			return false;
		}
		roomid = roomid.trim();
		if (roomid === "") {
			return false;
		} else if (!roomid) {
			return false;
		} else if (roomid=="test") {
			return false;
		}
		var roomid = roomid.replace(/[\W]+/g, "_");
		if (roomid.length > 50) {
			roomid = roomid.substring(0, 50);
		}
		return roomid;
	}
	
	var CtrlPressed = false;
	document.addEventListener("keydown", event => {
		if ((event.ctrlKey) || (event.metaKey)) { // detect if CTRL is pressed
			if (!CtrlPressed){
				CtrlPressed = true;
				$(function(){
				//	$(".draggable").unbind();
					$(".draggable").draggable({ snap: false , grid: [ 1,1 ] });
				});
				$(function(){
					//$(".resizable").unbind();
					$(".resizable").resizable({ snap: false , grid: [ 1,1 ] });
				});
				//errorlog("CtrlPressed :"+CtrlPressed);
			}
		}
	});
	
	document.addEventListener("keyup", event => {
		if ((event.ctrlKey) || (event.metaKey)) { // detect if CTRL is pressed
		//
		} else if (CtrlPressed){
			CtrlPressed = false;
			$(function(){
			//	$(".draggable").unbind();
				$(".draggable").draggable({ snap: true  , grid: [ 10,10 ] });
			});
			$(function(){
				//$(".resizable").unbind();
				$(".resizable").resizable({ snap: true , grid: [ 10, 10] });
			});
			//errorlog("CtrlPressed :"+CtrlPressed);
		}
	});
	
	
	var urlEdited = window.location.search.replace(/\?\?/g, "?");
	urlEdited = urlEdited.replace(/\?/g, "&");
	urlEdited = urlEdited.replace(/\&/, "?");

	if (urlEdited !== window.location.search){
		warnlog(window.location.search + " changed to " + urlEdited);
		window.history.pushState({path: urlEdited.toString()}, '', urlEdited.toString());
	}
	var urlParams = new URLSearchParams(urlEdited);
	
	var api = false;
	if (urlParams.has('osc') || urlParams.has('api')) {
		if (urlParams.get('osc') || urlParams.get('api')) {
			api = urlParams.get('osc') || urlParams.get('api');
		}
	}
	
	var streamIDs = [];
	var sourceSeen = new Map();
	var slotsNeeded = 1;
	var lastLayout = {"scene":"0", "layout":false};
	var lastLayoutRaw = false;
	var updateOnSlotChange = true;
	var assignSlotToGuest = true;
	var toggleLabel = false;
	var toggleBroadcast = false;
	var toggleEchoInvite = false;
	var toggleDenoiseInvite = false;
	var toggleAutogainInvite = false;
	
	var obfuscateInvites = false;
	var additionalParams = "";
	var messageList = [];
	var password = false;
	var syncOBS = false;
	var remoteSyncOBS = false;
	var showDirector = true;
	
	var currentOBSState = false;
	
	
	var aspectRatio = 16/9.0;
	var pixelDensity = 720;
	document.documentElement.style.setProperty('--aspect-ratio', aspectRatio);
	document.documentElement.style.setProperty('--aspect-ratio-widget', aspectRatio);
	
	
	var absolutePixel = false; 
	var advancedMode = false;
	var hh = pixelDensity;
	var ww = parseInt((pixelDensity*16/9) * (aspectRatio/(16/9)));
	
	document.documentElement.style.setProperty('--iframe-width', ww);
	document.documentElement.style.setProperty('--iframe-height',hh);
	
	if (urlParams.has("transparent")) {
	  document.querySelector("#canvas").style.backgroundColor = "transparent";
	  document.body.style.backgroundColor = "transparent";
	}
	
	var roomname = false;
	if (urlParams.has("room") || urlParams.has("r") ||urlParams.has("dir") || urlParams.has("director")){
		roomname = urlParams.get("room") || urlParams.get("r") ||urlParams.get("dir") || urlParams.get("director");
		roomname = sanitizeRoomName(roomname);
	}
	if (urlParams.has("updateonslotchange")){
		updateOnSlotChange = true;
	}
	
	var savedLastRoom = getStorage("savedRoom");
	
	if (savedLastRoom){
		if ("roomname" in savedLastRoom && savedLastRoom.roomname!==false){
			document.getElementById("savedroomname").value = savedLastRoom.roomname;
			document.getElementById("lastSavedRoom").classList.remove("hidden");
			if ("password" in savedLastRoom && savedLastRoom.password!==false){
				document.getElementById("savedpasswordlabel").classList.remove("hidden");
				document.getElementById("savedroompassword").value = savedLastRoom.password;
			} else {
				document.getElementById("savedpasswordlabel").classList.add("hidden");
			}
		} 
	}
	
	if (urlParams.has('password') || urlParams.has('pass') || urlParams.has('pw') || urlParams.has('p')) {
		password = urlParams.get('password') || urlParams.get('pass') || urlParams.get('pw') || urlParams.get('p') || "";
		password = password.trim();
		document.getElementById("savedroompassword").classList.add("hidden");
		document.getElementById("roompassword").classList.add("hidden");
	}
	
	function randomRoomName(){
		document.getElementById("roomname").value = generateString(8);
	}
	function randomPassword(){
		document.getElementById("roompassword").value = generateString(6, false);
	}
	
	function startLastRoom(){
		document.getElementById("roomname").value = document.getElementById("savedroomname").value;
		document.getElementById("roompassword").type = "password";
		document.getElementById("roompassword").value = document.getElementById("savedroompassword").value;
		startRoom.call(document.querySelector("#lastSavedRoom button"));
	}
	function startRoom(){
		var rid = document.getElementById("roomname").value.trim();
		if (rid == "test"){
			alert("Please enter a unique room name");
			return;
		}
		rid = sanitizeRoomName(rid);
		if (rid){
			if (password===false){
				var pid = document.getElementById("roompassword").value.trim();
				if (pid){ password = pid; }
			}
			var startButton = (this && this !== window && "disabled" in this) ? this : null;
			if (startButton) { startButton.disabled = true; }
			if (!roomname || roomname !== rid){
				var scopedSession = getStorage("savedSession:" + rid);
				var lastSavedRoomForSession = getStorage("savedRoom");
				if (!scopedSession && lastSavedRoomForSession && lastSavedRoomForSession.roomname === rid){
					scopedSession = getStorage("savedSession");
					if (scopedSession){ setStorage("savedSession:" + rid, scopedSession); }
				}
				if (scopedSession){
					try { savedSession = JSON.parse(scopedSession); }
					catch (sessionParseError){ savedSession = JSON.parse(JSON.stringify(initialLayouts)); }
					if (savedSession.settings){ applySettings(); }
				} else {
					savedSession = JSON.parse(JSON.stringify(initialLayouts));
					updateOnSlotChange = true;
					assignSlotToGuest = true;
					toggleLabel = false;
					toggleBroadcast = false;
					toggleEchoInvite = false;
					toggleDenoiseInvite = false;
					toggleAutogainInvite = false;
					obfuscateInvites = false;
					additionalParams = "";
					syncOBS = false;
					remoteSyncOBS = false;
					showDirector = true;
					aspectRatio = 16/9.0;
					pixelDensity = 720;
					absolutePixel = false;
					advancedMode = false;
				}
				savedSessionStorageKey = "savedSession:" + rid;
			}
			roomname = rid;
			try {
				loadIframe();
			} catch (startError) {
				console.error("Mixer2 room startup failed:", startError);
				if (iframe) {
					if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
					iframe = null;
				}
				roomname = false;
				if (startButton) startButton.disabled = false;
				alert("راه‌اندازی استودیو انجام نشد. خطای بارگذاری موتور را در Console مرورگر بررسی کنید.");
				return;
			}
			document.getElementById("welcomeWindow").classList.add("fadeout");
			setTimeout(function(){
				document.getElementById("welcomeWindow").classList.add("hidden");
			},500);
		} else {
			document.getElementById("roomname").classList.remove("shake");
			setTimeout(function(){document.getElementById("roomname").classList.add("shake");},10);
		}
	}
	
	function sanitize(string) {
		var temp = document.createElement('div');
		temp.textContent = string;
		return temp.innerHTML;
	}

	function EnterButtonChat(event){
		 // Number 13 is the "Enter" key on the keyboard
		var key = event.which || event.keyCode;
		if (key  === 13) {
			// Cancel the default action, if needed
			event.preventDefault();
			// Trigger the button element with a click
			sendChatMessage();
		}
	}
	
	
	function generateHash(str, length=false){
		var buffer = new TextEncoder("utf-8").encode(str);
		return crypto.subtle.digest("SHA-256", buffer).then(
			function (hash) {
				hash = new Uint8Array(hash);
				if (length){
					hash = hash.slice(0, parseInt(parseInt(length)/2));
				}
				hash = toHexString(hash);
				return hash;
			}
		);
	};
	function toHexString(byteArray){
		return Array.prototype.map.call(byteArray, function(byte){
			return ('0' + (byte & 0xFF).toString(16)).slice(-2);
		}).join('');
	}
	

	function sendChatMessage(){ // filtered + visual
		var msg = document.getElementById('chatInput').value;
		msg = sanitize(msg);
		if (msg==""){return;}
		iframe.contentWindow.postMessage({ sendChat: msg }, new URL(iframe.src, location.href).origin); 
		document.getElementById('chatInput').value = "";
		
		var message = {};
		message.label = "You:";
		message.type = "sent";
		message.msg = msg;
		
		updateMessages(message);
	}

	function timeSince(date) {

	  var seconds = Math.floor((new Date() - date) / 1000);

	  var interval = seconds / 31536000;

	  if (interval > 1) {
		return Math.floor(interval) + " years";
	  }
	  interval = seconds / 2592000;
	  if (interval > 1) {
		return Math.floor(interval) + " months";
	  }
	  interval = seconds / 86400;
	  if (interval > 1) {
		return Math.floor(interval) + " days";
	  }
	  interval = seconds / 3600;
	  if (interval > 1) {
		return Math.floor(interval) + " hours";
	  }
	  interval = seconds / 60;
	  if (interval > 1) {
		return Math.floor(interval) + " minutes";
	  }
	  return "Seconds ago";
	}

	function updateMessages(message = false){
		if (message){
			var time = timeSince(message.time);
			var msg = document.createElement("div");
			////// KEEP THIS IN /////////
			log(message.msg); // Display Recieved messages for View-Only clients.
			/////////////////////////////
			var label = "";
			if (message.label){
				label = message.label;
			} 
			
			if (message.type == "sent"){
				msg.innerHTML = "<span class='chat_message chat_sent'>"+message.msg + "  </span><i><small> <small>- "+time+"</small></small></i><span style='display:none'>"+label+"</span>";
				msg.classList.add("outMessage");
			} else if (message.type == "recv"){
				msg.innerHTML = label+"<span class='chat_message chat_recv'>"+message.msg + " </span><i><small> <small>- "+time+"</small></small></i>";
				msg.classList.add("inMessage");
			} else if (message.type == "action"){
				msg.innerHTML = label+"<span class='chat_message chat_action'>"+message.msg + " </span><i><small> <small>- "+time+"</small></small></i>";
				msg.classList.add("actionMessage");
			} else if (message.type == "alert"){
				msg.innerHTML = "<span class='chat_message chat_alert'>"+message.msg + " </span><i><small> <small>- "+time+"</small></small></i>";
				msg.classList.add("inMessage");
			} else {
				msg.innerHTML = "<span class='chat_message chat_other'>"+message.msg + "  </span><i><small> <small>- "+time+"</small></small></i>";
				msg.classList.add("inMessage");
			}
			document.getElementById("chatBody").appendChild(msg);
		} else {
			document.getElementById("chatBody").innerHTML = "";
			for (i in messageList){
				var time = timeSince(messageList[i].time);
				var msg = document.createElement("div");
				////// KEEP THIS IN /////////
				log(messageList[i].msg); // Display Recieved messages for View-Only clients.
				/////////////////////////////
				var label = "";
				if (messageList[i].label){
					label = messageList[i].label;
				} 
				
				if (messageList[i].type == "sent"){
					msg.innerHTML = "<span class='chat_message chat_sent'>"+messageList[i].msg + "  </span><i><small> <small>- "+time+"</small></small></i><span style='display:none'>"+label+"</span>";
					msg.classList.add("outMessage");
				} else if (messageList[i].type == "recv"){
					msg.innerHTML = label+"<span class='chat_message chat_recv'>"+messageList[i].msg + " </span><i><small> <small>- "+time+"</small></small></i>";
					msg.classList.add("inMessage");
				} else if (messageList[i].type == "action"){
					msg.innerHTML = label+"<span class='chat_message chat_action'>"+messageList[i].msg + " </span><i><small> <small>- "+time+"</small></small></i>";
					msg.classList.add("actionMessage");
				} else if (messageList[i].type == "alert"){
					msg.innerHTML = "<span class='chat_message chat_alert'>"+messageList[i].msg + " </span><i><small> <small>- "+time+"</small></small></i>";
					msg.classList.add("inMessage");
				} else {
					msg.innerHTML = "<span class='chat_message chat_other'>"+messageList[i].msg + "  </span><i><small> <small>- "+time+"</small></small></i>";
					msg.classList.add("inMessage");
				}
				
				document.getElementById("chatBody").appendChild(msg);
			}
		}
		//if (chatUpdateTimeout){
		//	clearInterval(chatUpdateTimeout);
		//}
		document.getElementById("chatBody").scrollTop = document.getElementById("chatBody").scrollHeight;
		//chatUpdateTimeout = setTimeout(function(){updateMessages()},60000);
	}
	
	
	
	var currentLayout = {};
	
	$(function(){
		$( "#containermenu" ).sortable({
			stop: function( event, ui ) {saveSession();},
			distance: 20
		});
		
		 $("#containermenu").on('wheel', function(e) {
			e.preventDefault();
			$(this).scrollLeft($(this).scrollLeft() + e.originalEvent.deltaY);
		});
	});
	
	function swapNodes(n1, n2) {
		var p1 = n1.parentNode;
		var p2 = n2.parentNode;
		var i1, i2;

		if ( !p1 || !p2 || p1.isEqualNode(n2) || p2.isEqualNode(n1) ) return;

		for (var i = 0; i < p1.children.length; i++) {
			if (p1.children[i].isEqualNode(n1)) {
				i1 = i;
			}
		}
		for (var i = 0; i < p2.children.length; i++) {
			if (p2.children[i].isEqualNode(n2)) {
				i2 = i;
			}
		}

		if ( p1.isEqualNode(p2) && i1 < i2 ) {
			i2++;
		}
		p1.insertBefore(n2, p1.children[i1]);
		p2.insertBefore(n1, p2.children[i2]);
	}

	function drag(ev) {
		var data = ev.dataTransfer.getData("text");
		var origThing = document.getElementById(data);
	
		ev.dataTransfer.setData("text", ev.target.id);
		var eles = document.querySelectorAll(".thing");
		for (var i=0;i<eles.length;i++){
			if (eles[i].id == ev.target.id){continue;}
			if (!ev.target.dataset.slot){
				if (eles[i].id == "delete"){
					if (!ev.target.classList.contains("disconnected")){
						continue;
					} else {
						eles[i].style.boxShadow = "0px 0px 8px 2px #F00";
						continue;
					}
				}
			}
			
			eles[i].style.boxShadow = "0px 0px 8px 2px #Fff";
		}
		var eles = document.querySelectorAll(".empty");
		for (var i=0;i<eles.length;i++){
			eles[i].style.boxShadow = "0px 0px 8px 2px #Fff";
		}
	}

	function drop(ev) {
		ev.preventDefault();
		var data = ev.dataTransfer.getData("text");
		var origThing = document.getElementById(data);
		ev.target.style.border = "";
		origThing.style.border = "";
		
		if (ev.target.classList.contains("thing")){
			
			swapNodes( ev.target, origThing);
			var slot = parseInt(origThing.dataset.slot);
			origThing.dataset.slot = parseInt(ev.target.dataset.slot);
			ev.target.dataset.slot = slot;
			var oldColor = origThing.style.backgroundColor;
			origThing.style.backgroundColor = ev.target.style.backgroundColor;
			ev.target.style.backgroundColor = oldColor;
			//ev.target.classList.add("empty");
		} else if (ev.target.classList.contains("empty")){
		
			if (!ev.target.dataset.slot){return;}
			if (ev.target.dataset.slot=="undefined"){return;}
			if (ev.target.dataset.slot=="undefined"){return;}
			
			ev.target.parentNode.insertBefore(origThing, ev.target.nextSibling);
			
			if (origThing.dataset.slot && (origThing.dataset.slot!=="undefined")){
				document.querySelectorAll("[data-slot='"+origThing.dataset.slot+"']").forEach(ele=>{ele.style.display = "block";})
				document.querySelectorAll("[data-slot='"+origThing.dataset.slot+"']").forEach(ele=>{ele.classList.remove("hidden");})
			}
			origThing.dataset.slot = ev.target.dataset.slot;
			ev.target.style.display = "none";
			ev.target.classList.add("hidden");
			//ev.target.classList.remove("empty");
			origThing.style.backgroundColor = ev.target.style.backgroundColor;
		}
		
		var eles = document.querySelectorAll(".thing");
		for (var i=0;i<eles.length;i++){
			eles[i].style.boxShadow =  "unset";
		}
		var eles = document.querySelectorAll(".empty");
		for (var i=0;i<eles.length;i++){
			eles[i].style.boxShadow = "unset";
		}
	}
	
	function dragenter(event) {
		event.preventDefault();
		if ( event.target.classList.contains("thing") ) {
			event.target.style.border = "3px dotted black";
		} else if (event.target.classList.contains("empty")){
			event.target.style.border =  "3px dotted black";
		}
	}

	function dragleave(event) {
		event.preventDefault();
		if (event.target.classList.contains("thing")){
			event.target.style.border = "";
		} else if (event.target.classList.contains("empty")){
			event.target.style.border = "";
		}
	}

	
	function dropRemove(ev) {
		ev.preventDefault();
		var data = ev.dataTransfer.getData("text");
		var origThing = document.getElementById(data);
		
		ev.target.style.border = "";
		origThing.style.border = "";
		
		if (origThing.dataset.slot){
			document.querySelector("[data-slot='"+origThing.dataset.slot+"']").style.display = "block";
			document.querySelector("[data-slot='"+origThing.dataset.slot+"']").classList.remove("hidden");
			document.querySelector("[data-slot='"+origThing.dataset.slot+"']").classList.add("empty");
			delete origThing.dataset.slot;
		}
		
		origThing.style.backgroundColor = "#000"; 
		if (ev.target.classList.contains("thing")){
			ev.target.parentNode.insertBefore(origThing, ev.target.nextSibling);
		} else {
			ev.target.appendChild(origThing);
		}
		document.getElementById("col2").appendChild(document.getElementById("demoDrop"));
		document.getElementById("col2").appendChild(document.getElementById("delete"));
		
		var eles = document.querySelectorAll(".thing");
		for (var i=0;i<eles.length;i++){
			eles[i].style.boxShadow =  "unset";
		}
		var eles = document.querySelectorAll(".empty");
		for (var i=0;i<eles.length;i++){
			eles[i].style.boxShadow = "unset";
		}
		
		if (ev.target.id == "delete"){
			if (origThing.classList.contains("disconnected")){
				if (!origThing.dataset.slot){
					origThing.remove();
					return;
				}
			}
		}
	}
	
	
	
	function updateList(autoadd=false){
		//<div id="col2" ondrop="dropRemove(event)" ondragover="allowDrop(event)">
		//	<div class="thing" draggable="true" ondragstart="drag(event)" id="thing4">THING 4</div>	
		//	<div class="thing" draggable="true" ondragstart="drag(event)" id="thing1">THING 1</div>	
		//</div>
		for (var i=0;i<streamIDs.length;i++){
			if (!document.getElementById("sid_"+streamIDs[i])){
				var thing = document.createElement("div");
				thing.draggable = true;
				thing.classList.add("thing");
				thing.ondblclick = function(ev){
					var origThing = ev.target;
					if (origThing.parentNode.id == "col1"){return;}
					ev.preventDefault();
					var target = document.querySelector("[data-slot][class='empty']:not([class='hidden'])");
					origThing.style.border = "";
					  
					var eles = document.querySelectorAll(".thing");
					for (var i=0;i<eles.length;i++){
						eles[i].style.boxShadow =  "unset";
					}
					var eles = document.querySelectorAll(".empty");
					for (var i=0;i<eles.length;i++){
						eles[i].style.boxShadow = "unset";
					}

					if (target.classList.contains("thing")){
						swapNodes( target, origThing);
						var slot = origThing.dataset.slot;
						origThing.dataset.slot = target.dataset.slot;
						target.dataset.slot = slot;
						var oldColor = origThing.style.backgroundColor;
						origThing.style.backgroundColor = target.style.backgroundColor;
						target.style.backgroundColor = oldColor;
						//target.classList.add("empty");
						//target.classList.add("empty");
					} else if (target.classList.contains("empty")){
					
						if (!target.dataset.slot){return;}
						if (target.dataset.slot=="undefined"){return;}
						if (target.dataset.slot=="undefined"){return;}
						target.parentNode.insertBefore(origThing, target.nextSibling);
						
						if (origThing.dataset.slot && (origThing.dataset.slot!=="undefined")){
							document.querySelector("[data-slot='"+origThing.dataset.slot+"']").style.display = "block";
							document.querySelector("[data-slot='"+origThing.dataset.slot+"']").classList.remove("hidden");
						}
						origThing.dataset.slot = target.dataset.slot;
						target.style.display = "none";
						target.classList.add("hidden");
						//target.classList.remove("empty");
						origThing.style.backgroundColor = target.style.backgroundColor;
					}
				};
				thing.addEventListener("dragstart", drag);
				
				thing.dataset.sid = streamIDs[i];
				thing.id = "sid_"+streamIDs[i];
				thing.innerText = streamIDs[i];
				thing.title = "This object represents a media stream. Drag it to a slot to include it in a layout. It will not activate until the layout is re-set or triggered."
				document.getElementById("col2").appendChild(thing);
				
				thing.classList.add("shake");
				setTimeout(function(ele){ele.classList.remove("shake");},500,thing);
			} else{
				document.getElementById("sid_"+streamIDs[i]).classList.remove("disconnected");
				document.getElementById("sid_"+streamIDs[i]).title = "Connected and ready to be placed";
			}
		}
		try {
			if (streamIDs.length>2){
				document.getElementById("demoDrop").style.display = "none" 
			} else if (streamIDs.length==0){
				document.getElementById("demoDrop").style.display = "unset"
				document.getElementById("col2").appendChild(document.getElementById("demoDrop"));
			} else {
				document.getElementById("col2").appendChild(document.getElementById("demoDrop"));
			}
		}catch(e){}
		document.getElementById("col2").appendChild(document.getElementById("delete"));
		
		if (autoadd){
			var event = new MouseEvent('dblclick', {
				'view': window,
				'bubbles': true,
				'cancelable': true
			  });
			document.getElementById("sid_"+autoadd).dispatchEvent(event);
		}
	}
	
	var colors = [
		"#00AAAA",
		"#FF0000",
		"#0000FF",
		"#AA00AA",
		"#00FF00",
		"#AAAA00",
		"#AACC44",
		"#CCAA44",
		"#CC44AA",
		"#44AACC"
	];
	
	
	var initialLayouts = {};
	initialLayouts.layouts = [];
	var data = [
		{x:0, y:0, w:100, h:100}
	];
	initialLayouts.layouts.push(data);
	
	var data = [
		null,
		{x:0, y:0, w:100, h:100}
	];
	initialLayouts.layouts.push(data);
	
	var data = [
		null,
		null,
		{x:0, y:0, w:100, h:100}
	];
	initialLayouts.layouts.push(data);
	
	var data = [
		null,
		null,
		null,
		{x:0, y:0, w:100, h:100}
	];
	initialLayouts.layouts.push(data);
	
	var data = [
		{x:0, y:0, w:50, h:100, c:false},
		{x:50, y:0, w:50, h:100, c:false}
	];
	initialLayouts.layouts.push(data);

	var data = [
		{x:70, y:70, w:30, h:30, z:1, c:true},
		{x:0, y:0, w:100, h:100, z:0, c:false}
	];
	initialLayouts.layouts.push(data);

	var data = [
		{x:0, y:0, w:50, h:50, c:true},
		{x:50, y:0, w:50, h:50, c:true},
		{x:0, y:50, w:50, h:50, c:true},
		{x:50, y:50, w:50, h:50, c:true}
	];
	initialLayouts.layouts.push(data);
	
	var data = [
		{x:0, y:16.667, w:66.667, h:66.667, c:true},
		{x:66.667, y:0, w:33.333, h:33.333, c:true},
		{x:66.667, y:33.333, w:33.333, h:33.333, c:true},
		{x:66.667, y:66.667, w:33.333, h:33.333, c:true}
	];
	initialLayouts.layouts.push(data);
	
	function applySettings(){
		if (savedSession.settings && ("updateOnSlotChange" in savedSession.settings)){
			updateOnSlotChange = savedSession.settings.updateOnSlotChange;
			if (!updateOnSlotChange){
				getById("updateOnSlotChange").value = "off";
				getById("updateOnSlotChange").checked = false;
				getById("updateOnSlotChange").removeAttribute('checked');
			} else {
				getById("updateOnSlotChange").value = "on";
				getById("updateOnSlotChange").checked = true;
			}
		}
		if (savedSession.settings && ("assignSlotToGuest" in savedSession.settings)){
			assignSlotToGuest = savedSession.settings.assignSlotToGuest;
			if (!assignSlotToGuest){
				getById("assignSlotToGuest").value = "off";
				getById("assignSlotToGuest").checked = false;
				getById("assignSlotToGuest").removeAttribute('checked');
			} else {
				getById("assignSlotToGuest").value = "on";
				getById("assignSlotToGuest").checked = true;
			}
		}
		if (savedSession.settings && ("toggleLabel" in savedSession.settings)){
			toggleLabel = savedSession.settings.toggleLabel;
			if (!toggleLabel){
				getById("toggleLabel").value = "off";
				getById("toggleLabel").checked = false;
				getById("toggleLabel").removeAttribute('checked');
			} else {
				getById("toggleLabel").value = "on";
				getById("toggleLabel").checked = true;
			}
		}
		if (savedSession.settings && ("toggleBroadcast" in savedSession.settings)){
			toggleBroadcast = savedSession.settings.toggleBroadcast;
			if (!toggleBroadcast){
				getById("toggleBroadcast").value = "off";
				getById("toggleBroadcast").checked = false;
				getById("toggleBroadcast").removeAttribute('checked');
			} else {
				getById("toggleBroadcast").value = "on";
				getById("toggleBroadcast").checked = true;
			}
		}
		
		if (savedSession.settings && ("toggleEchoInvite" in savedSession.settings)){
			toggleEchoInvite = savedSession.settings.toggleEchoInvite;
			if (!toggleEchoInvite){
				getById("echoInvite").value = "off";
				getById("echoInvite").checked = false;
				getById("echoInvite").removeAttribute('checked');
			} else {
				getById("echoInvite").value = "on";
				getById("echoInvite").checked = true;
			}
		}
		if (savedSession.settings && ("toggleDenoiseInvite" in savedSession.settings)){
			toggleDenoiseInvite = savedSession.settings.toggleDenoiseInvite;
			if (!toggleDenoiseInvite){
				getById("denoiseInvite").value = "off";
				getById("denoiseInvite").checked = false;
				getById("denoiseInvite").removeAttribute('checked');
			} else {
				getById("denoiseInvite").value = "on";
				getById("denoiseInvite").checked = true;
			}
		}
		if (savedSession.settings && ("toggleAutogainInvite" in savedSession.settings)){
			toggleAutogainInvite = savedSession.settings.toggleAutogainInvite;
			if (!toggleAutogainInvite){
				getById("autogainInvite").value = "off";
				getById("autogainInvite").checked = false;
				getById("autogainInvite").removeAttribute('checked');
			} else {
				getById("autogainInvite").value = "on";
				getById("autogainInvite").checked = true;
			}
		}
		
		
		if (savedSession.settings && ("obfuscateInvites" in savedSession.settings)){
			obfuscateInvites = savedSession.settings.obfuscateInvites;
			if (!obfuscateInvites){
				getById("obfuscateInvites").value = "off";
				getById("obfuscateInvites").checked = false;
				getById("obfuscateInvites").removeAttribute('checked');
			} else {
				getById("obfuscateInvites").value = "on";
				getById("obfuscateInvites").checked = true;
			}
		}
		
		//
		if (savedSession.settings && ("additionalParams" in savedSession.settings)){
			additionalParams = savedSession.settings.additionalParams;
			if (!additionalParams){
				getById("additionalParams").value = "";
			} else {
				getById("additionalParams").value = additionalParams;
			}
		}
		
		if (savedSession.settings && ("syncOBS" in savedSession.settings)){
			syncOBS = savedSession.settings.syncOBS;
			if (!syncOBS){
				getById("syncOBS").value = "off";
				getById("syncOBS").checked = false;
				getById("syncOBS").removeAttribute('checked');
			} else {
				getById("syncOBS").value = "on";
				getById("syncOBS").checked = true;
			}
		}
		
		if (savedSession.settings && ("remoteSyncOBS" in savedSession.settings)){
			remoteSyncOBS = savedSession.settings.remoteSyncOBS;
			if (!remoteSyncOBS){
				getById("remoteSyncOBS").value = "off";
				getById("remoteSyncOBS").checked = false;
				getById("remoteSyncOBS").removeAttribute('checked');
			} else {
				getById("remoteSyncOBS").value = "on";
				getById("remoteSyncOBS").checked = true;
			}
		}
		
		if (savedSession.settings && ("showDirector" in savedSession.settings)){
			showDirector = savedSession.settings.showDirector;
			if (!showDirector){
				getById("showDirector").value = "off";
				getById("showDirector").checked = false;
				getById("showDirector").removeAttribute('checked');
			} else {
				getById("showDirector").value = "on";
				getById("showDirector").checked = true;
			}
		}
		
		
		if (savedSession.settings && ("aspectRatio" in savedSession.settings)){
			aspectRatio = savedSession.settings.aspectRatio;
			changeAspectRatio(aspectRatio,false);
	
			document.querySelectorAll(".aspectbutton").forEach(ele=>{
				if ((ele.dataset.value == "169") && (aspectRatio == 16/9.0)){
					ele.checked = true;
					ele.value = true;
				} else if (ele.dataset.value == aspectRatio){
					ele.checked = true;
					ele.value = true;
				} else {
					ele.checked = false;
					ele.value = false;
				}
			});
		}
		if (savedSession.settings && ("advancedMode" in savedSession.settings)){
			advancedMode = savedSession.settings.advancedMode;
			if (!advancedMode){
				getById("advancedMode").value = "off";
				getById("advancedMode").checked = false;
				getById("advancedMode").removeAttribute('checked');
			} else {
				getById("advancedMode").value = "on";
				getById("advancedMode").checked = true;
			}
			if (iframe && iframe.contentWindow){
				iframe.contentWindow.postMessage({"advancedMode":advancedMode}, new URL(iframe.src, location.href).origin);
			}
		}
		if (savedSession.settings && ("absolutePixel" in savedSession.settings)){
			absolutePixel = savedSession.settings.absolutePixel;
			
			document.querySelectorAll(".absolutePosition").forEach(ele=>{
			
				if (ele.dataset.value == "true"){
					if (true == absolutePixel){
						ele.checked = true;
						ele.value = true;
					} else {
						ele.checked = false;
						ele.value = false;
					}
				} else {
					if (false == absolutePixel){
						ele.checked = true;
						ele.value = true;
					} else {
						ele.checked = false;
						ele.value = false;
					}
				}
			
			});
		}
		
		//if (savedSession.settings && ("autoMixerSceneName" in savedSession.settings)){
		//	autoMixerSceneName = savedSession.settings.autoMixerSceneName;
		//}
		
		
		if (savedSession.settings && ("pixelDensity" in savedSession.settings)){
			pixelDensity = savedSession.settings.pixelDensity;
			if (pixelDensity==1080){
			
				document.querySelectorAll(".pixeldensity").forEach(ele=>{
					if (ele.dataset.value == pixelDensity){
						ele.checked = true;
						ele.value = true;
					} else {
						ele.checked = false;
						ele.value = false;
					}
				});
		
				var hh = pixelDensity;
				var ww = parseInt((pixelDensity*16/9) * (aspectRatio/(16/9)));
				
				changeAspectRatio(aspectRatio,false);
				
				document.documentElement.style.setProperty('--iframe-width', ww+"px");
				document.documentElement.style.setProperty('--iframe-height', hh+"px");
				
				
			
			//	getById("syncOBS").value = "off";
			//	getById("syncOBS").checked = false;
			//	getById("syncOBS").removeAttribute('checked');
			}
		}
	}
	
	var savedSessionStorageKey = roomname ? ("savedSession:" + roomname) : "savedSession";
	var savedSession = roomname ? getStorage(savedSessionStorageKey) : "";
	if (!savedSession && roomname){
		var previousRoomForMigration = getStorage("savedRoom");
		if (previousRoomForMigration && previousRoomForMigration.roomname === roomname){
			savedSession = getStorage("savedSession");
			if (savedSession){ setStorage(savedSessionStorageKey, savedSession); }
		}
	}
	if (savedSession){
		savedSession = JSON.parse(savedSession);
		applySettings();
	} else {
		savedSession = JSON.parse(JSON.stringify(initialLayouts));
	}
	
	if (urlParams.has("hidedirector")){
		showDirector = false;
		if (savedSession.settings){
			savedSession.settings.showDirector = false;
		}
	}
	
	if (iframe){
		if (remoteSyncOBS){
			iframe.contentWindow.postMessage({ layouts: savedSession.layouts , obsSceneTriggers: savedSession.obsScenes}, new URL(iframe.src, location.href).origin); 
		} else {
			iframe.contentWindow.postMessage({ layouts: savedSession.layouts }, new URL(iframe.src, location.href).origin); 
		}
	}
	
	var guestPositions = {};
	
	function submitChange(element){
		if (element.checked){
			updateOnSlotChange=true;
		} else {
			element.removeAttribute('checked');
			updateOnSlotChange=false;
		}
		saveSession();
	}
	
	function submitChange2(element){
		if (element.checked){
			assignSlotToGuest=true;
			iframe.contentWindow.postMessage({"slotmode":1}, new URL(iframe.src, location.href).origin);
		} else { // do not assign guests to slots automatically
			element.removeAttribute('checked');
			assignSlotToGuest=false
			iframe.contentWindow.postMessage({"slotmode":2}, new URL(iframe.src, location.href).origin);;
		}
		saveSession();
	}
	
	function submitChange3(element){
		if (element.checked){
			syncOBS=true;
		} else { // do not assign guests to slots automatically
			element.removeAttribute('checked');
			syncOBS=false
		}
		saveSession();
	}
	
	function submitChange5(element){
		if (element.checked){
			remoteSyncOBS=true;
			if (iframe){
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts , obsSceneTriggers: savedSession.obsScenes}, new URL(iframe.src, location.href).origin); 
			}
		} else { // do not assign guests to slots automatically
			if (iframe){
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts , obsSceneTriggers: false}, new URL(iframe.src, location.href).origin); 
			}
			element.removeAttribute('checked');
			remoteSyncOBS=false
		}
		saveSession();
	}
	
	function submitChange4(element){
		if (element.checked){
			showDirector=true;
		} else { // do not assign guests to slots automatically
			element.removeAttribute('checked');
			showDirector=false
		}
		saveSession();
		
		if (document.getElementById("vdoninja")){
			document.getElementById("vdoninja").src = createIframeURL();
		}
	}
	
	function toggleAdvanced(element){
		if (element.checked){
			iframe.contentWindow.postMessage({"advancedMode":true}, new URL(iframe.src, location.href).origin);
			advancedMode = true;
		} else {
			element.removeAttribute('checked');
			iframe.contentWindow.postMessage({"advancedMode":false}, new URL(iframe.src, location.href).origin);
			advancedMode = false;
		}
		saveSession();
	}
	
	function exportSession() {
		var content = JSON.stringify(savedSession,null,2);
		var fileName = roomname + ".json";
		var a = document.createElement("a");
		var file = new Blob([content], {type: 'text/plain'});
		a.href = URL.createObjectURL(file);
		a.download = fileName;
		a.click();
	}
	
	function importSession(event){
		var reader = new FileReader();
		reader.onload = function(event){
			log(event.target.result);
			try {
				var obj = JSON.parse(event.target.result);
			} catch(e){
				alert("File is not a valid JSON file");
				return;
			}
			if ("layouts" in obj){
				var yes = confirm("Are you sure? This will clear the current session");
				if (!yes){return;}
				savedSession = obj;
				document.getElementById("containermenu").innerHTML = "";
				drawAddNewLayout2();
				drawAddNewLayout3();
				
				for (var i in savedSession.layouts){
					if (savedSession.obsScenes && savedSession.obsScenes[i]){
						drawLayout(savedSession.layouts[i], false, savedSession.obsScenes[i]);
					} else {
						drawLayout(savedSession.layouts[i]);
					}
				}
				alert("The saved session has been imported and loaded.");
			} else {
				alert("File contains no valid session information");
			}
		};
		reader.readAsText(event.target.files[0]);
	 
	}
	
	function resetLayouts(){
		var yes = confirm("Are you sure? This will reset all the layouts.");
		if (!yes){return;}
	
		document.getElementById("containermenu").innerHTML = "";
	
		drawAddNewLayout2();
		drawAddNewLayout3();
		
		savedSession.obsScenes = []; 
		savedSession.layouts = initialLayouts.layouts;
		
		for (var i in savedSession.layouts){
			drawLayout(savedSession.layouts[i]);
		}
		saveSession();
	}
	
	function updateLayouts(){
		document.getElementById("containermenu").innerHTML = "";
		
		var slots = document.getElementById("col1").children;
		for (var i=0;i<slots.length;i++){
			slots[i].style.backgroundColor = colors[i];
			slots[i].style.opacity = "0.9";
		}
		
		drawAddNewLayout2();
		drawAddNewLayout3();
		
		for (var i in savedSession.layouts){
			if (savedSession.obsScenes && savedSession.obsScenes[i]){
				drawLayout(savedSession.layouts[i], false, savedSession.obsScenes[i]);
			} else {
				drawLayout(savedSession.layouts[i]);
			}
		}
	}
	
	
	
	function wipeLayouts(){
	
		var yes = confirm("Are you sure? This will delete all the layouts.");
		if (!yes){return;}
	
		document.getElementById("containermenu").innerHTML = "";
	
		drawAddNewLayout2();
		drawAddNewLayout3();
		savedSession.obsScenes = [];
		savedSession.layouts = [];
		for (var i in savedSession.layouts){
			drawLayout(savedSession.layouts[i]);
		}
		saveSession();
	}
	
	var injectCSS = `
		#directorLinks1,#directorLinks2 {
			display:none!important;
		}
		.directorsgrid .vidcon {
			display: inline-block !important;
			width: 293.7px !important;
			background: #3e3e3e00;
			color: #FCFCFC;
			vertical-align: top;
			border: 1px solid #2e445c;
			padding: 10px;
			border-radius: 10px;
			background: #2e445c;
			box-shadow: 20px 20px 60px #182430, -20px -20px 60px #283c52;
		}
	`;
	
	injectCSS = encodeURIComponent(btoa(injectCSS));
	
	function copyFunction(copyText, evt = false) {
		if (evt){
			if ("buttons" in evt) {
				if (evt.buttons !== 0){return;}
			} else if ("which" in evt){
				if (evt.which !== 0){return;}
			}
			popupMessage(evt);
			evt.preventDefault();
			evt.stopPropagation();
		}

		try {
			copyText.select();
			copyText.setSelectionRange(0, 99999);
			document.execCommand("copy");
		} catch (e) {
			var dummy = document.createElement('input');
			document.body.appendChild(dummy);
			dummy.value = copyText;
			dummy.select();
			document.execCommand('copy');
			document.body.removeChild(dummy);
		}
		return false;
	}
	
	
	
	function popupMessage(e, message = "Copied to Clipboard") { // right click menu

		var posx = 0;
		var posy = 0;

		if (!e) var e = window.event;

		if (e.pageX || e.pageY) {
			posx = e.pageX;
			posy = e.pageY;
		} else if (e.clientX || e.clientY) {
			posx = e.clientX + document.body.scrollLeft + document.documentElement.scrollLeft;
			posy = e.clientY + document.body.scrollTop + document.documentElement.scrollTop;
		}

		posx += 10;


		var menu = getById("messagePopup");
		menu.innerHTML = "<center>" + message + "</center>";
		var menuState = 0;
		var menuWidth;
		var menuHeight;
		var menuPosition;
		var menuPositionX;
		var menuPositionY;

		var windowWidth;
		var windowHeight;

		if (menuState !== 1) {
			menuState = 1;
			menu.classList.add("context-menu--active");
		}

		menuWidth = menu.offsetWidth + 4;
		menuHeight = menu.offsetHeight + 4;

		windowWidth = window.innerWidth;
		windowHeight = window.innerHeight;

		if ((windowWidth - posx) < menuWidth) {
			menu.style.left = windowWidth - menuWidth + "px";
		} else {
			menu.style.left = posx + "px";
		}

		if ((windowHeight - posy) < menuHeight) {
			menu.style.top = windowHeight - menuHeight + "px";
		} else {
			menu.style.top = posy + "px";
		}

		function toggleMenuOff() {
			if (menuState !== 0) {
				menuState = 0;
				menu.classList.remove("context-menu--active");
			}
		}
		menu.classList.remove("fadeout");
		
		setTimeout(function() {
			menu.classList.add("fadeout");
		}, 500);
		
		setTimeout(function() {
			toggleMenuOff();
		}, 1500);
	}
	
	function generateString(LLL = 7, usewords=true){
		var text = "";
		var words = ["the","of","to","and","a","in","is","it","you","that","he","was","for","on","are","with","as","I","his","they","be","at","one","have","this","from","or","had","by","word","but","what","some","we","can","out","other","were","all","there","when","up","use","your","how","said","an","each","she","which","do","their","time","if","will","way","about","many","then","them","write","would","like","so","these","her","long","make","thing","see","him","two","has","look","more","day","could","go","come","did","number","sound","no","most","people","my","over","know","water","than","call","first","who","may","down","side","been","now","find","any","new","work","part","take","get","place","made","live","where","after","back","little","only","round","man","year","came","show","every","good","me","give","our","under","name","very","through","just","form","sentence","great","think","say","help","low","line","differ","turn","cause","much","mean","before","move","right","boy","old","too","same","tell","does","set","three","want","air","well","also","play","small","end","put","home","read","hand","port","large","spell","add","even","land","here","must","big","high","such","follow","act","why","ask","men","change","went","light","kind","off","need","house","picture","try","us","again","animal","point","mother","world","near","build","self","earth","father","head","stand","own","page","should","country","found","answer","school","grow","study","still","learn","plant","cover","food","sun","four","between","state","keep","eye","never","last","let","thought","city","tree","cross","farm","hard","start","might","story","saw","far","sea","draw","left","late","run","don't","while","press","close","night","real","life","few","north","open","seem","together","next","white","children","begin","got","walk","example","ease","paper","group","always","music","those","both","mark","often","letter","until","mile","river","car","feet","care","second","book","carry","took","science","eat","room","friend","began","idea","fish","mountain","stop","once","base","hear","horse","cut","sure","watch","color","face","wood","main","enough","plain","girl","usual","young","ready","above","ever","red","list","though","feel","talk","bird","soon","body","dog","family","direct","pose","leave","song","measure","door","product","black","short","numeral","class","wind","question","happen","complete","ship","area","half","rock","order","fire","south","problem","piece","told","knew","pass","since","top","whole","king","space","heard","best","hour","better","true .","during","hundred","five","remember","step","early","hold","west","ground","interest","reach","fast","verb","sing","listen","six","table","travel","less","morning","ten","simple","several","vowel","toward","war","lay","against","pattern","slow","center","love","person","money","serve","appear","road","map","rain","rule","govern","pull","cold","notice","voice","unit","power","town","fine","certain","fly","fall","lead","cry","dark","machine","note","wait","plan","figure","star","box","noun","field","rest","correct","able","pound","done","beauty","drive","stood","contain","front","teach","week","final","gave","green","oh","quick","develop","ocean","warm","free","minute","strong","special","mind","behind","clear","tail","produce","fact","street","inch","multiply","nothing","course","stay","wheel","full","force","blue","object","decide","surface","deep","moon","island","foot","system","busy","test","record","boat","common","gold","possible","plane","stead","dry","wonder","laugh","thousand","ago","ran","check","game","shape","equate","hot","miss","brought","heat","snow","tire","bring","yes","distant","fill","east","paint","language","among","grand","ball","yet","wave","drop","heart","am","present","heavy","dance","engine","position","arm","wide","sail","material","size","vary","settle","speak","weight","general","ice","matter","circle","pair","include","divide","syllable","felt","perhaps","pick","sudden","count","square","reason","length","represent","art","subject","region","energy","hunt","probable","bed","brother","egg","ride","cell","believe","fraction","forest","sit","race","window","store","summer","train","sleep","prove","lone","leg","exercise","wall","catch","mount","wish","sky","board","joy","winter","sat","written","wild","instrument","kept","glass","grass","cow","job","edge","sign","visit","past","soft","fun","bright","gas","weather","month","million","bear","finish","happy","hope","flower","clothe","strange","gone","jump","baby","eight","village","meet","root","buy","raise","solve","metal","whether","push","seven","paragraph","third","shall","held","hair","describe","cook","floor","either","result","burn","hill","safe","cat","century","consider","type","law","bit","coast","copy","phrase","silent","tall","sand","soil","roll","temperature","finger","industry","value","fight","lie","beat","excite","natural","view","sense","ear","else","quite","broke","case","middle","kill","son","lake","moment","scale","loud","spring","observe","child","straight","consonant","nation","dictionary","milk","speed","method","organ","pay","age","section","dress","cloud","surprise","quiet","stone","tiny","climb","cool","design","poor","lot","experiment","bottom","key","iron","single","stick","flat","twenty","skin","smile","crease","hole","trade","melody","trip","office","receive","row","mouth","exact","symbol","die","least","trouble","shout","except","wrote","seed","tone","join","suggest","clean","break","lady","yard","rise","bad","blow","oil","blood","touch","grew","cent","mix","team","wire","cost","lost","brown","wear","garden","equal","sent","choose","fell","fit","flow","fair","bank","collect","save","control","decimal","gentle","woman","captain","practice","separate","difficult","doctor","please","protect","noon","whose","locate","ring","character","insect","caught","period","indicate","radio","spoke","atom","human","history","effect","electric","expect","crop","modern","element","hit","student","corner","party","supply","bone","rail","imagine","provide","agree","thus","capital","won't","chair","danger","fruit","rich","thick","soldier","process","operate","guess","necessary","sharp","wing","create","neighbor","wash","bat","rather","crowd","corn","compare","poem","string","bell","depend","meat","rub","tube","famous","dollar","stream","fear","sight","thin","triangle","planet","hurry","chief","colony","clock","mine","tie","enter","major","fresh","search","send","yellow","gun","allow","print","dead","spot","desert","suit","current","lift","rose","continue","block","chart","hat","sell","success","company","subtract","event","particular","deal","swim","term","opposite","wife","shoe","shoulder","spread","arrange","camp","invent","cotton","born","determine","quart","nine","truck","noise","level","chance","gather","shop","stretch","throw","shine","property","column","molecule","select","wrong","gray","repeat","require","broad","prepare","salt","nose","plural","anger","claim","continent","oxygen","sugar","death","pretty","skill","women","season","solution","magnet","silver","thank","branch","match","suffix","especially","fig","afraid","huge","sister","steel","discuss","forward","similar","guide","experience","score","apple","bought","led","pitch","coat","mass","card","band","rope","slip","win","dream","evening","condition","feed","tool","total","basic","smell","valley","nor","double","seat","arrive","master","track","parent","shore","division","sheet","substance","favor","connect","post","spend","chord","fat","glad","original","share","station","dad","bread","charge","proper","bar","offer","segment","slave","duck","instant","market","degree","populate","chick","dear","enemy","reply","drink","occur","support","speech","nature","range","steam","motion","path","liquid","log","meant","quotient","teeth","shell","neck"];
		
		if (usewords){
			for (var i=0;i<2;i++){
				try{
					var rndint = parseInt(Math.random()*1000);
					text += words[rndint];
				} catch(e){}
			}
		}
		var possible = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
		text += possible.charAt(Math.floor(Math.random() * possible.length));
		while (text.length<LLL){
			text += possible.charAt(Math.floor(Math.random() * possible.length));
		}
		try{
			text = text.replaceAll('AD', 'vDAv'); // avoiding adblockers
			text = text.replaceAll('Ad', 'vdAv');
			text = text.replaceAll('ad', 'vdav');
			text = text.replaceAll('aD', 'vDav');
		} catch(e){errorlog(e);}
		
		log(text);
		return text;
	};
	
	function hotkeyCheck(event){
		if (event.target && (event.target.tagName == "INPUT")){warnlog("input in focus; return");return;}
		var value = parseInt(event.key);
		if (value == event.key){
			log(value);
			try {
				if (document.querySelector("#containermenu").children[value]){
					document.querySelector("#containermenu").children[value].querySelector("canvas").click();
					document.querySelector("#containermenu").children[value].classList.add("shake");
					setTimeout(function(ele){ele.classList.remove("shake");},500,document.querySelector("#containermenu").children[value]);
				}
			} catch(e){}
		}
	}
	
	var iframe = null;
	
	function createIframeURL(){
		var additional = ""; // guest/scene links also
		if (password){
			additional = "&password="+encodeURIComponent(password);
		}
		
		var additional2 = ""; // this iframe only
		if (api){
			additional2 += "&api="+encodeURIComponent(api);
		}
		
		if (assignSlotToGuest){
			additional2+="&slotmode";
		} else {
			additional2+="&slotmode=2";
		}
		
	
		if (!advancedMode){
			additional2+="&novice";
		}
	
		if (showDirector && !urlParams.has("showdirector")){
			additional2+="&showdirector";
		} 
		
		var iframesrc = "./index.html?ltb=1500&nocontrolbarspace&transparent&hideheader&showlabels&hidetranslate&cleandirector&chatbutton=0&director="+roomname+additional+additional2+"&b64css="+injectCSS;
		
		if (urlParams.has('ltb')){
			iframesrc = iframesrc.replace("ltb=1500&","");
		}
		var passthrough = new URLSearchParams();
		urlParams.forEach(function(value, key){
			if (!["room","r","dir","director","password","pass","pw","p","api","osc","slotmode","novice","b64css"].includes(key.toLowerCase())) passthrough.set(key,value);
		});
		var extraQuery = passthrough.toString();
		if (extraQuery) iframesrc += "&" + extraQuery;
		return iframesrc
	}
	
	function loadIframe(){
		if (iframe){return;}
		iframe = document.createElement("iframe");
		iframe.allow = "autoplay;camera;microphone;fullscreen;picture-in-picture;display-capture;screen-wake-lock;accelerometer;midi;geolocation;gyroscope;";
		iframe.setAttribute("allowtransparency", "true");
		iframe.setAttribute("crossorigin", "anonymous");
		iframe.setAttribute("credentialless", "true");
		iframe.id = "vdoninja";
		
		roomname = sanitizeRoomName(roomname);
		if (!roomname){
			roomname = generateString(10);
		}
		
		if (roomname!==false){
			setStorage("savedRoom", {roomname:roomname,password:password}, 9999);
		}
		
		var iframesrc = createIframeURL();
		
		var additional = ""; // guest/scene links also
		if (password){
			additional = "&password="+password;
		}
		
		document.title = "Mixer: "+roomname;
		
		<!-- var button = document.createElement("button"); -->
		<!-- button.innerHTML = "Refresh list &#x21bb;";  -->
		<!-- button.onclick = function(){iframe.contentWindow.postMessage({"getStreamIDs":true}, new URL(iframe.src, location.href).origin);}; -->
		<!-- button.style.display = "block"; -->
		<!-- button.classList.add("menuButton"); -->
		<!-- document.getElementById("sources").appendChild(button); -->
		
		var title = document.createElement("center");
		title.innerText = roomname;
		title.style.width = "120px";
		title.style.display = "block";
		title.style.userSelect = "all";
		title.style.color = "#d8d8d8";
		title.style.margin = "0 auto";
		document.getElementById("sources").appendChild(title);
		var fontSize = 16; // Start with a base font size in pixels
		title.style.fontSize = fontSize + 'px';
		while (title.scrollWidth > title.offsetWidth) {
		  fontSize--;
		  title.style.fontSize = fontSize + 'px';
		}
		
		if (password){
			var button = document.createElement("button");
			button.innerHTML = "Copy Password 📋"; 
			button.style.fontSize = "70%";
			button.style.color = "white";
			button.style.padding = "0";
			button.style.background = "#6665";
			
			button.title = "Copy the room password to the clipboard";
			button.classList.add("menuButton");
			button.onclick = function(){
				var bhis = this;
				navigator.clipboard.writeText(password).then(() => {
					bhis.innerText = "copied to clipboard!";
					setTimeout((bhis) => {
						bhis.innerText =  "Copy Password 📋"; 
					}, 1000, bhis);
				}).catch(err => {
					console.error('Error in copying text: ', err);
				});
			};
			document.getElementById("sources").appendChild(button);
		}
		
		var button = document.createElement("button");
		button.innerHTML = "Switch Modes &#x21bb;"; 
		button.title = "Toggle between director view and scene preview modes";
		button.classList.add("menuButton");
		button.state = false;
		button.dataset.state = button.state;
		button.onclick = function(){
			this.state = !this.state; 
			this.dataset.state = this.state;
			
			iframe.contentWindow.postMessage({"previewMode":this.state, "layout":currentLayout, "target": "*"}, new URL(iframe.src, location.href).origin);
			if (this.state){
				this.innerHTML = "Director View &#x21bb;"; 
				iframe.classList.add("aspectRatio");
				iframe.classList.add("fade2black");
				this.title = "Switch to the director room mode";
			} else {
				this.innerHTML = "Scene Preview &#x21bb;"; 
				this.title = "Switch to scene preview mode";
				iframe.classList.remove("aspectRatio"); 
				iframe.classList.remove("fade2black");
			}
			
		};
		document.getElementById("sources").appendChild(button);
		
		var button = document.createElement("button");
		button.innerHTML = "Mixer Settings ⚙︎"; 
		button.onclick = showSettings;
		button.id = "showSettings";
		button.classList.add("menuButton");  
		document.getElementById("sources").appendChild(button);
		
		var button = document.createElement("button");
		button.innerHTML = "Add Stream ID"; 
		button.title = "Create a placeholder for a stream ID; the guest doesn't need to be connected yet.";
		button.classList.add("menuButton");
		//button.state = false;
		button.dataset.state = button.state;
		button.onclick = function(){
			//this.state = !this.state; 
			//this.dataset.state = this.state;
			var sid = prompt("What is the stream ID for this invite?");
			if (sid){
				if (sid in streamIDs){
					if (document.getElementById("sid_"+sid)){
						document.getElementById("sid_"+sid).classList.remove("shake");
						setTimeout(function(){document.getElementById("sid_"+sid).classList.add("shake");},10);
					} else {
						updateList();
					}
				} else {
					streamIDs.push(sid);
					updateList();
					if (document.getElementById("sid_"+sid)){
						document.getElementById("sid_"+sid).classList.add("disconnected");
						document.getElementById("sid_"+sid).title = "Not currently connected, but can still be placed";
					}
				}
			}
		};
		button.style.display = "none";
		document.getElementById("sources").appendChild(button);
		
		
		var button = document.createElement("button");
		button.innerHTML = "Invite Settings";
		button.classList.add("menuButton");
		button.state = false;
		button.dataset.state = button.state;
		button.id = "inviteGuestButton";
		button.onclick = showInviteOptions;
		document.getElementById("sources").appendChild(button);
	
		
		var a = document.createElement("a");
		a.innerHTML = "Invite Guest Link 📎"; 
		//a.href = "./?room="+roomname+"&broadcast"+additional;
		a.target = "_blank";
		a.id = "mainInviteLink";
		a.onclick = function(evt){copyFunction(this, evt);};
		document.getElementById("sources").appendChild(a);
		updateInviteLinks();
		
		var a = document.createElement("a");
		a.innerHTML = "Scene View Link 📎";
		a.href = "./?scene=0&layout&remote&showlabels&room="+roomname+additional;
		a.target = "_blank";
		a.onclick = function(evt){copyFunction(this, evt);};
		document.getElementById("sources").appendChild(a);
		
		
		var button = document.createElement("button");
		button.innerHTML = "Publish to Twitch";
		button.id = "publishTwitch";
		button.onclick = function(){
			var URL = window.location.href.split("/");
			URL.pop();
			URL = URL.join("/");
			URL+="/?scene=0&layout&remote&room="+roomname+additional;
			URL+="&cleanviewer&chroma=000&ssar=landscape&nosettings&prefercurrenttab&showlabels&selfbrowsersurface=include&displaysurface=browser&np&nopush&publish&whippush=twitch&whippushtoken&screenshareaspectratio="+aspectRatio+"&locked="+aspectRatio;
			var win = window.open( URL ,'targetWindow', 'toolbar=no,location=no,status=no,scaling=no,menubar=no,scrollbars=no,resizable=no,width=1280,height=720');
			win.focus();
			win.resizeTo(1280,720);
		};
		document.getElementById("sources").appendChild(button);
		
		var button = document.createElement("button");
		button.innerHTML = "Publish via WHIP";
		button.id = "publishOther";
		button.onclick = function(){
			var URL = window.location.href.split("/");
			URL.pop();
			URL = URL.join("/");
			URL+="/?scene=0&layout&remote&room="+roomname+additional;
			URL+="&cleanviewer&chroma=000&ssar=landscape&nosettings&showlabels&prefercurrenttab&selfbrowsersurface=include&displaysurface=browser&np&nopush&publish&whippush&screenshareaspectratio="+aspectRatio+"&locked="+aspectRatio;
			var win = window.open( URL ,'targetWindow', 'toolbar=no,location=no,status=no,scaling=no,menubar=no,scrollbars=no,resizable=no,width=1280,height=720');
			win.focus();
			win.resizeTo(1280,720);
		};
		document.getElementById("sources").appendChild(button);
	
		var slots = document.getElementById("col1").children;
		for (var i=0;i<slots.length;i++){
			slots[i].style.backgroundColor = colors[i];
			slots[i].style.opacity = "0.9";
		}
		
		drawAddNewLayout2();
		drawAddNewLayout3();
		 
		 
		 for (var i in savedSession.layouts){
			if (savedSession.obsScenes && savedSession.obsScenes[i]){
				drawLayout(savedSession.layouts[i], false, savedSession.obsScenes[i]);
			} else {
				drawLayout(savedSession.layouts[i]);
			}
		}
		
		document.getElementById("chatModule").classList.remove("hidden");
		
		iframe.onload = function(){
			if (remoteSyncOBS){
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts , obsSceneTriggers: savedSession.obsScenes}, new URL(iframe.src, location.href).origin); 
			} else {
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts }, new URL(iframe.src, location.href).origin); 
			}
			if (typeof window.mixer2EngineLoaded === "function") { window.mixer2EngineLoaded(); }
		};
		iframe.onerror = function(){ if (typeof window.mixer2EngineFailed === "function") { window.mixer2EngineFailed(); } };
		
		iframe.src = iframesrc;
		var iframeContainer = document.getElementById("iframeContainer");
		iframeContainer.appendChild(iframe);
		document.getElementById("container").appendChild(iframeContainer);
		if (typeof window.mixer2Activate === "function") { window.mixer2Activate(); }
		
		iframe.contentWindow.addEventListener("keydown", hotkeyCheck);
		document.addEventListener("keydown", hotkeyCheck);
		
		////////////  LISTEN FOR EVENTS

		var eventMethod = window.addEventListener ? "addEventListener" : "attachEvent";
		var eventer = window[eventMethod];
		var messageEvent = eventMethod === "attachEvent" ? "onmessage" : "message";

		/// If you have a routing system setup, you could have just one global listener for all iframes instead.
		
		eventer(messageEvent, function (e) {
			if (e.source != iframe.contentWindow){return} // reject messages send from other iframes
			if (!e.data || typeof e.data !== "object") { return; }
			
			if (e.data.streamIDs && typeof e.data.streamIDs === "object") {
				const received = Array.isArray(e.data.streamIDs) ? e.data.streamIDs : Object.keys(e.data.streamIDs);
				const next = Array.from(new Set(received.filter(id => typeof id === "string" && id.length > 0 && id !== "undefined" && id !== "false")));
				// A director snapshot may be incomplete while switching layouts.
				// Keep recently observed sources through transient missing snapshots.
				const now = Date.now();
				for (const id of next) sourceSeen.set(id, now);
				for (const [id, seen] of sourceSeen) {
					if (now - seen > 30000 && !Object.values(guestPositions).includes(id)) sourceSeen.delete(id);
				}
				const merged = Array.from(sourceSeen.keys());
				const changed = JSON.stringify(streamIDs) !== JSON.stringify(merged);
				streamIDs = merged;
				if (changed) {
					updateList();
				}
				// Re-render even when stream IDs are unchanged: slot state may have changed.
				if (typeof window.mixer2RenderSources === "function") window.mixer2RenderSources();
			}
			
			if ("gotChat" in e.data){
				messageList.push(e.data.gotChat);
				messageList = messageList.slice(-100);
				updateMessages(e.data.gotChat);
			} else if ("messageList" in e.data){
				messageList = e.data.messageList;
				updateMessages();
			}
			
			if (e.data.type === 'frame') {
			  if (e.data.frame) {
				// Store by slot if available in the response
				if (e.data.slot) {
				  var slotId = parseInt(e.data.slot) - 1;
				  layoutFrames[slotId] = e.data.frame;
				  updateElementWithFrame(slotId, e.data.frame);
				} 
				// Also store by streamID mapping
				else if (e.data.streamID) {
				  for (var slotId in guestPositions) {
					if (guestPositions[slotId] === e.data.streamID) {
					  slotId = parseInt(slotId) - 1; // Convert to 0-based slot index
					  layoutFrames[slotId] = e.data.frame;
					  updateElementWithFrame(slotId, e.data.frame);
					  break;
					}
				  }
				}
			  }
			}
			
			if ("action" in e.data){
				
				if (e.data.action === "widget-src"){
					if (e.data.value){
						widgetSrc = true;
					} else {
						widgetSrc = false;
					}
					changeAspectRatio(aspectRatio,false);
				}
				
				if (e.data.action === "slot-updated"){
					for (var i in guestPositions){
						if (guestPositions[i] === e.data.streamID){
							delete guestPositions[i];
						}
					}
					if (Number(e.data.value)>0 && e.data.streamID) guestPositions[e.data.value] = e.data.streamID; // value is slot ID
                    if(typeof window.mixer2RenderSources==="function") window.mixer2RenderSources();
					if (updateOnSlotChange){
						remoteActivate(false, lastLayoutRaw);
					}
				}
			
				if (e.data.action === "layout-updated"){
					log(e.data);
					let value = e.data.value;
					if (parseInt(value) == value) {
						value = parseInt(value);
						if (value == 0) {
							value = false;
						} else {
							value -= 1;
						}
						lastLayoutRaw = null;
					} else if (typeof value === "string") {
						try {
							if (checkType(JSON.parse(value)) === "Array") {
								lastLayoutRaw = value || [];
								lastLayout = null;
								var layoutButtons = document.querySelectorAll(".pressed");
								for (var i = 0;i<layoutButtons.length;i++){
									layoutButtons[i].classList.remove("pressed");
								}
							} else if (checkType(JSON.parse(value)) === "Object") {
								//lastLayoutRaw = null;
								currentLayout = value;
							}
						} catch(e){
							warnlog(e);
						}
						
					} else if (checkType(value) === "Array") {
						lastLayoutRaw = value || [];
						lastLayout = null;
						var layoutButtons = document.querySelectorAll(".pressed");
						for (var i = 0;i<layoutButtons.length;i++){
							layoutButtons[i].classList.remove("pressed");
						}
					} else if (checkType(value) === "Object") {
						//lastLayoutRaw = null;
						currentLayout = value;
					}
				}
			
				if (e.data.action === "layout-index"){
					log(e.data);
					if ("value" in e.data){
						
						var idx = parseInt(e.data.value) || 0;
						if (!idx){
							var ele = document.getElementById("automix");
						} else {
							var ele = document.querySelectorAll("#containermenu .canvasContainer")[idx];
						}
						
						var layoutButtons = document.querySelectorAll(".pressed");
						for (var i = 0;i<layoutButtons.length;i++){
							layoutButtons[i].classList.remove("pressed");
						}
						if (ele){
							try {
								let lll = ele.querySelector("canvas").layout || null;
								console.warn(lll);
								remoteActivate(false, lll, true);
								ele.classList.add("pressed");
								ele.classList.add("shake");
								setTimeout(function(ele){ele.classList.remove("shake");},500,ele);
							} catch(e){
								errorlog(e);
							}
						} else {
							errorlog("No ele found");
						}
						
					}
				}
				
				if (e.data.action && (e.data.action == "scene-connected")){
					log(e.data);
					if (lastLayout && lastLayout.scene == e.data.value){
						var layoutIssue = {};
						layoutIssue.layout = lastLayout.layout;
						if (e.data.UUID){
							layoutIssue.UUID = e.data.UUID;
						}
						layoutIssue.scene = lastLayout.scene
						iframe.contentWindow.postMessage(lastLayout, new URL(iframe.src, location.href).origin);
					}
				}
				
				if (e.data.action && (e.data.action == "guest-connected")){
					log(e.data);
					if (lastLayout){
						var layoutIssue = {};
						layoutIssue.layout = lastLayout.layout;
						if (e.data.UUID){
							layoutIssue.UUID = e.data.UUID;
						}
						iframe.contentWindow.postMessage(lastLayout, new URL(iframe.src, location.href).origin);
					}
				}
				
				if (e.data.action && (e.data.action == "view-connection")){
					log(e.data);
					if (!e.data.value && e.data.streamID){
						
						for (var i in guestPositions){
							if (guestPositions[i] === e.data.streamID){
								delete guestPositions[i];
							}
						}
						
						if (updateOnSlotChange){
							remoteActivate(false, lastLayoutRaw);
						}
					}
				}
				
				if (e.data.action && (e.data.action == "director-share")){
					if (!e.data.value && e.data.streamID){
						for (var i in guestPositions){
							if (guestPositions[i] === e.data.streamID){
								delete guestPositions[i];
							}
						}
						if (updateOnSlotChange){
							remoteActivate(false, lastLayoutRaw);
						}
					}
				}
				
				if (e.data.action == "obs-state"){
					if (e.data.value && e.data.value.details){
						currentOBSState = e.data.value.details;
						
						if (currentOBSState.currentScene && currentOBSState.currentScene.name){
							console.log("Current OBS scene: " + currentOBSState.currentScene.name);
							
							if (remoteSyncOBS){
								
								//if (document.getElementById("automix") && autoMixerSceneName && autoMixerSceneName.toLowerCase().trim() == currentOBSState.currentScene.name.toLowerCase().trim()){
									//document.getElementById("automix").click();
									//console.log("Auto mix remotely selected; matched OBS scene");
									//return;
								//}
								var layouts = document.querySelectorAll(".canvasContainer>canvas");
								for (var i=0;i<layouts.length;i++){
									if (!("layout" in layouts[i])){
										console.log("no layout");
										continue;
									}
									try {
										var obs = layouts[i].obsSceneName || false;
										console.log("obs scene names: "+obs+ " vs "+currentOBSState.currentScene.name);
										if (obs && (obs+"").toLowerCase().trim() == currentOBSState.currentScene.name.toLowerCase().trim()){
											if (layouts[i].parentNode && layouts[i].parentNode.classList.contains("pressed")){
												console.log("Matched scene already active");
											} else {
												console.log("Syncing with OBS; matched");
												layouts[i].click(); // triggers for everyone else.
											}
											break;
										}
									} catch(e){
										console.log(obs);
										errorlog(e);
									}
								}
							}
						} else {
							console.log("No current scene in OBS's output");
						}
					}
				}
			
			}
			<!-- if ("streamIDs" in e.data){ -->
				<!-- streamIDs = []; -->
				<!-- for (var key in e.data.streamIDs){ -->
					<!-- streamIDs.push(key); -->
					<!-- updateList(key); -->
				<!-- } -->
				
				<!-- console.log(streamIDs); -->
			<!-- } -->
		});
	}
	
	function removeStorage(cname){
		localStorage.removeItem(cname);
	}

	function setStorage(cname, cvalue, hours=9999){ // not actually a cookie
		var now = new Date();
		var item = {
			value: cvalue,
			expiry: now.getTime() + (hours * 60 * 60 * 1000),
		};
		try{
			localStorage.setItem(cname, JSON.stringify(item));
		}catch(e){errorlog(e);}
	}

	function getStorage(cname) {
		try {
			var itemStr = localStorage.getItem(cname);
		} catch(e){
			errorlog(e);
			return;
		}
		if (!itemStr) {
			return "";
		}
		var item = JSON.parse(itemStr);
		var now = new Date();
		if (now.getTime() > item.expiry) {
			localStorage.removeItem(cname);
			return "";
		}
		return item.value;
	}
	
	var salt = location.hostname; // this should be the default for self-hosting
	
	if (location.hostname == "vdo.ninja"){ // for vdo.ninja
		salt = "vdo.ninja";
	} else if (location.hostname == "steveseguin.github.io"){ // allows github to be a backup of vdo.ninja ; passwords will still work
		salt = "vdo.ninja";
	} else if (["vdo.ninja","rtc.ninja","versus.cam","socialstream.ninja"].includes(location.hostname.split(".").slice(-2).join("."))){ 
		salt = location.hostname.split(".").slice(-2).join("."); // official sub-domains will retain their passwords; ie: proxy.vdo.ninja
	} else {
		salt = location.hostname; // someuser.github.io is going to be secure, versus johndoe.github.io.  
	}
	
	function showSettings(){
		applySettings();
		document.getElementById("sceneSettings").classList.remove("hidden");
	}
	
				
	function showInviteOptions(event=false){
		document.getElementById("inviteOptions").classList.remove("hidden");
		updateInviteLinks();
	}
	
	async function updateInviteLinks(event=false){	
		var additional = "";
		
		if (password){
			var hash = password.trim();
			hash = encodeURIComponent(hash);
			hash = await generateHash(hash + salt, 4);
			additional += "&hash="+hash;
		}
		
		if (document.getElementById("toggleLabel").checked){
			additional += "&label";
			toggleLabel = true;
		} else {
			toggleLabel= false;
		}
		
		if (document.getElementById("toggleBroadcast").checked){
			additional += "&layout"; // do not use &broadcast with &layout, else you will get broken results.
			toggleBroadcast = true;
		} else {
			additional += "&broadcast";
			toggleBroadcast = false;
		}
		
		
		if (document.getElementById("echoInvite").checked){
			additional += "&ec=0"; // do not use &broadcast with &layout, else you will get broken results.
			toggleEchoInvite = true;
		}
		
		if (document.getElementById("denoiseInvite").checked){
			additional += "&dn=0"; // do not use &broadcast with &layout, else you will get broken results.
			toggleDenoiseInvite = true;
		}
		
		if (document.getElementById("autogainInvite").checked){
			additional += "&ag=0"; // do not use &broadcast with &layout, else you will get broken results.
			toggleAutogainInvite = true;
		}
		
		document.querySelectorAll(".roomname").forEach(ele=>{
			ele.innerText = roomname;
		});

		var URL = window.location.href.split("/");
		URL.pop();
		URL = URL.join("/");
		var inviteURL = URL+"/?room="+roomname+additional;
		
		
		if (document.getElementById("additionalParams").value.trim().length){
			additionalParams = document.getElementById("additionalParams").value.trim();
			if (!additionalParams.startsWith("&")){
				additionalParams = "&"+additionalParams;
			}
			inviteURL += additionalParams;
		} else {
			additionalParams = "";
		}
		
		
		if (document.getElementById("obfuscateInvites").checked){
			obfuscateInvites = true;
			inviteURL = processInvite(inviteURL);
		} else {
			obfuscateInvites = false;
		}
		
		
		document.getElementById("mainInviteLink").href = inviteURL
		
		document.querySelectorAll(".inviteLink").forEach(ele=>{
			if (ele.tagName == "A"){
				ele.href = inviteURL
				ele.title = "Copy link to clipboard";
				ele.onclick = function(evt){copyFunction(inviteURL, evt);};
			} else if (document.getElementById("obfuscateInvites").checked){
				ele.innerHTML = inviteURL;
				ele.onclick = function(evt){copyFunction(inviteURL, evt);};
				ele.title = "Copy link to clipboard";
			} else if (ele.tagName == "I"){
				ele.innerHTML = "URL + ?room="+roomname+additional+additionalParams;
			}
		});
	
		if (event){
			document.querySelectorAll(".inviteLink").forEach(ele=>{
				ele.classList.remove("shake");
				ele.classList.add("shake");
				setTimeout(function(ele){ele.classList.remove("shake");},500,ele);
			});
			saveSession();
		}
	}
	
	
	function addLayout(){
		var layout = prompt("Enter your new layout as a JSON string", '[{"x":0,"y":0,"w":100,"h":100}]');
		layout = JSON.parse(layout);
		log(layout);
		drawLayout(layout);
	}
	
	function addLayout0(item=false){
	
		closeScene();
		
		iframe.classList.add("hidden");
		document.getElementById("canvas").classList.remove("hidden");
		document.getElementById("containerMenu2").classList.add("hidden");
		
		document.getElementById("containerMenu0").classList.remove("hFadeOut");
		document.getElementById("containerMenu0").classList.remove("hidden");
		document.getElementById("containerMenu0").classList.add("hFadeIn");
		
		document.getElementById("iframeContainer").classList.remove("tFadeStart");
		document.getElementById("iframeContainer").classList.add("tFadeIn");
		document.getElementById("iframeContainer").classList.remove("tFadeout");
		
				
		try {
			if (!item.target){
				document.getElementById("canvas").obsSceneName = item.parentNode.querySelector("canvas").obsSceneName;;
			} else {
				document.getElementById("canvas").obsSceneName = parseInt(Math.random()*1000000000)+"";
				document.getElementById("canvas").sceneName = parseInt(Math.random()*1000000000);
			}
		} catch(e){
			document.getElementById("canvas").obsSceneName = "";
			errorlog(e);
		}
		
		try {
			var tar = item.parentNode.querySelector("canvas").sceneName;
			document.getElementById("canvas").sceneName = tar;
		} catch(e){
			document.querySelectorAll(".editButton").forEach(ele=>{
				ele.dataset.state = "inactive";
			});
		}
		
	}
	
	function addLayout2(item=false){
	
		closeScene();
		
		document.getElementById("containerMenu0").classList.add("hidden");
		
		//document.getElementById("containermenu").classList.add("hidden");
		iframe.classList.add("hidden");
		document.getElementById("containerMenu2").classList.add("hFadeIn");
		document.getElementById("containerMenu2").classList.remove("hFadeOut");
		document.getElementById("containerMenu2").classList.remove("hidden");
		
		//document.getElementById("canvas").classList.remove("shake");
		document.getElementById("iframeContainer").classList.remove("tFadeStart");
		document.getElementById("iframeContainer").classList.add("tFadeIn");
		document.getElementById("iframeContainer").classList.remove("tFadeout");
		
		startFrameRequests();
		
		document.getElementById("canvas").classList.remove("hidden");
		
		//if (item.target){
		//	item = item.target;
		//}
		
		try {
			if (!item.target){
				document.getElementById("canvas").obsSceneName = item.parentNode.querySelector("canvas").obsSceneName;;
			} else {
				document.getElementById("canvas").obsSceneName = parseInt(Math.random()*1000000000)+"";
				document.getElementById("canvas").sceneName = parseInt(Math.random()*1000000000);
			}
		} catch(e){
			document.getElementById("canvas").obsSceneName = "";
			errorlog(e);
		}
		
		try {
			document.getElementById("canvas").sceneName = item.parentNode.querySelector("canvas").sceneName;
		} catch(e){
			document.querySelectorAll(".editButton").forEach(ele=>{
				ele.dataset.state = "inactive";
			});
			addOldElement({});
			addElement();
		}
	}
	
	function closeScene(){
		//document.getElementById("containermenu").classList.remove("hidden");
		iframe.classList.remove("hidden");
		document.getElementById("containerMenu2").classList.remove("hFadeIn");
		document.getElementById("containerMenu2").classList.add("hFadeOut");
		
		document.getElementById("containerMenu0").classList.remove("hFadeIn");
		document.getElementById("containerMenu0").classList.add("hFadeOut");
		//document.getElementById("containerMenu2").classList.add("hidden");
		document.getElementById("canvas").classList.add("hidden");
		document.getElementById("canvas").innerHTML = "";
		
		stopFrameRequests();
		
		document.getElementById("iframeContainer").classList.remove("tFadeIn");
		document.getElementById("iframeContainer").classList.add("tFadeout");
		
		document.querySelectorAll(".editButton").forEach(ele=>{
			ele.dataset.state = "inactive";
		});
	}
	
	function compareZ( a, b ) { // sorts layout based on z-index.
		var aa = a.z || a.zIndex || 0;
		var bb = b.z || b.zIndex || 0;
		if ( aa > bb ){
			return 1;
		}
		if ( aa < bb ){
			return -1;
		}
		return 0;
	}

	function processInvite(input){
	
		if (input.startsWith("https://obs.ninja/")){
			input = input.replace('https://vdo.ninja/', '');
		} else if (input.startsWith("http://obs.ninja/")){
			input = input.replace('http://vdo.ninja/', '');
		} else if (input.startsWith("obs.ninja/")){
			input = input.replace('vdo.ninja/', '');
		} else if (input.startsWith("https://vdo.ninja/")){
			input = input.replace('https://vdo.ninja/', 'vdo.ninja/');
		} else if (input.startsWith("http://vdo.ninja/")){
			input = input.replace('http://vdo.ninja/', 'vdo.ninja/');
		} 
		
		input = input.replace('&view=', '&v=');
		input = input.replace('&view&', '&v&');
		input = input.replace('?view&', '?v&');
		input = input.replace('?view=', '?v=');
		
		input = input.replace('&videobitrate=', '&vb=');
		input = input.replace('?videobitrate=', '?vb=');
		input = input.replace('&bitrate=', '&vb=');
		input = input.replace('?bitrate=', '?vb=');
		
		input = input.replace('?audiodevice=', '?ad=');
		input = input.replace('&audiodevice=', '&ad=');
		
		input = input.replace('?label=', '?l=');
		input = input.replace('&label=', '&l=');
		
		input = input.replace('?stereo=', '?s=');
		input = input.replace('&stereo=', '&s=');
		input = input.replace('&stereo&', '&s&');
		input = input.replace('?stereo&', '?s&');
		
		input = input.replace('?webcam&', '?wc&');
		input = input.replace('&webcam&', '&wc&');
		
		input = input.replace('?remote=', '?rm=');
		input = input.replace('&remote=', '&rm=');
		
		input = input.replace('?password=', '?p=');
		input = input.replace('&password=', '&p=');
		
		input = input.replace('&maxvideobitrate=', '&mvb=');
		input = input.replace('?maxvideobitrate=', '?mvb=');
		
		input = input.replace('&maxbitrate=', '&mvb=');
		input = input.replace('?maxbitrate=', '?mvb=');
		
		input = input.replace('&height=', '&h=');
		input = input.replace('?height=', '?h=');
		
		input = input.replace('&width=', '&w=');
		input = input.replace('?width=', '?w=');
		
		input = input.replace('&quality=', '&q=');
		input = input.replace('?quality=', '?q=');
		
		input = input.replace('&cleanoutput=', '&clean=');
		input = input.replace('?cleanoutput=', '?clean=');
		
		input = input.replace('&maxviewers=', '&clean=');
		input = input.replace('?maxviewers=', '?clean=');
		
		input = input.replace('&framerate=', '&fr=');
		input = input.replace('?framerate=', '?fr=');
		
		input = input.replace('&fps=', '&fr=');
		input = input.replace('?fps=', '?fr=');
		
		input = input.replace('&permaid=', '&push=');
		input = input.replace('?permaid=', '?push=');
		
		input = input.replace('&roomid=', '&r=');
		input = input.replace('?roomid=', '?r=');
		
		input = input.replace('&room=', '&r=');
		input = input.replace('?room=', '?r=');
		
		return "https://invite.cam/"+CryptoJS.AES.encrypt(input, atob('T0JTTklOSkFGT1JMSUZF')).toString();
	}
	
	function drawLayout(layoutOriginal, sceneName=false, obsSceneName = ""){
	 
		var layout = [];
		
		for (var i=0;i<layoutOriginal.length;i++){
			if (!layoutOriginal[i]){
				continue;
			}
			if (!("slot" in layoutOriginal[i])){ 
				layoutOriginal[i].slot = i;
			}
			layout.push(layoutOriginal[i]);
		}
		
		layout.sort(compareZ);
		
		var canvas = document.createElement('canvas');
		canvas.width="80";
		canvas.height="45";
		
		var ctx = canvas.getContext('2d');
		
		ctx.beginPath();
		ctx.rect(0, 0, 80, 45);
		ctx.fillStyle = "#000";
		ctx.fill();
		
		for (var i=0;i<layout.length;i++){
			
			ctx.fillStyle = colors[parseInt(layout[i].slot)]; 
			ctx.lineWidth = 3;
			
			var x = layout[i].x*0.8 || parseFloat(100*layout[i].xp/(pixelDensity*16/9)*0.8) ||  0;
			var y = layout[i].y*0.45 || parseFloat(100*layout[i].yp/(pixelDensity*16/9)*0.8) ||  0;
			var w = layout[i].w*0.8 || parseFloat(100*layout[i].wp/(pixelDensity*16/9)*0.8) ||  0;
			var h = layout[i].h*0.45 || parseFloat(100*layout[i].hp/(pixelDensity*16/9)*0.8) ||  0;
			
			ctx.beginPath();
			ctx.rect(x, y, w, h);
			ctx.fill();
		}
		canvas.layout = JSON.stringify(layout);
		canvas.onclick = remoteActivate;
		
		if (slotsNeeded<layout.length){
			slotsNeeded = layout.length;
			for (var i=0;i<slotsNeeded;i++){
				if (!document.querySelector("div[data-slot='"+(i+1)+"']")){
					var emptySlot = document.createElement("div");
					emptySlot.innerHTML = "SLOT "+(i+1);
					emptySlot.classList.add("empty");
					emptySlot.dataset.slot = (i+1)+"";
					emptySlot.style.backgroundColor = colors[i];
					document.getElementById("col1").appendChild(emptySlot);					
				}
			}
		}
		
		var editButton = document.createElement("button");
		editButton.innerHTML = "🔧";
		editButton.classList.add("editButton");
		editButton.title = "Edit this layout";
		editButton.dataset.state = "inactive";
		editButton.onclick = function(){
			getById("saveAndClose").classList.remove("shake");
			if (this.dataset.state == "active"){
				setTimeout(function(){getById("saveAndClose").classList.add("shake");},10);
			}
			document.querySelectorAll(".editButton").forEach(ele=>{
				ele.dataset.state = "inactive";
			});
			this.dataset.state = "active";
			addLayout2(this); 
			addOldElement(JSON.parse(this.parentNode.querySelector("canvas").layout));
		}
		
		var setButton = document.createElement("button");
		setButton.innerHTML = "Set";
		setButton.classList.add("setButton");
		
		setButton.onclick = function(e){
			remoteActivate(e, setButton.parentNode.querySelector("canvas").layout);
		}
		
		var hotkey = document.createElement("div");
		hotkey.title = "Keyboard hotkey value. Drag elements around to change order.";
		
		if (!sceneName){
			sceneName = parseInt(Math.random()*1000000);
		}	
		canvas.sceneName = sceneName;
		
		canvas.obsSceneName = obsSceneName;
		
		canvas.title = "Activate this layout; the view scene link will be updated";
		
		var canvasContainer = document.createElement("div");
		canvasContainer.appendChild(editButton);
		//canvasContainer.appendChild(setButton);
		canvasContainer.appendChild(canvas);
		canvasContainer.appendChild(hotkey);
		canvasContainer.classList.add("canvasContainer");
		
		var eles = document.getElementById("containermenu").children;
		for (var i =0;i<eles.length;i++){ // replace if existing
			var t = eles[i].querySelector("canvas");
			if (t && t.sceneName && (t.sceneName ==sceneName)){
				t.parentNode.parentNode.insertBefore(canvasContainer, t.parentNode);
				t.parentNode.remove();
				return;
			}
		}
		
		//if (customlayout){
		//	document.getElementById("addlayout").parentNode.insertBefore(canvasContainer, document.getElementById("addlayout"));
		//} else {
		document.getElementById("containermenu").appendChild(canvasContainer);
		//}
		return canvasContainer;
		
	}
	
	function drawAutoLayout(){
		
		var canvas = document.createElement('canvas');
		canvas.width="80";
		canvas.height="45";
		var ctx = canvas.getContext('2d');
		var container = document.createElement('div');
		container.classList.add("inline");
		container.appendChild(canvas);
		document.getElementById("containermenu").appendChild(container);
		ctx.beginPath();
		ctx.rect(0, 0, 80, 45);
		ctx.fillStyle = "#000";
		ctx.fill();
		
		ctx.fillStyle = "#FFF";
		ctx.font = "15px Arial";
		ctx.fillText(" Clear ", 16, 20);
		ctx.fillText(" Layout ", 12, 37);
		
		canvas.layout = false;
		canvas.onclick = remoteActivate;
	}
	
	function drawAddNewLayout(){
		
		var canvas = document.createElement('canvas');
		canvas.width="80";
		canvas.height="45";
		var ctx = canvas.getContext('2d');
		var container = document.createElement('div');
		container.classList.add("inline");
		container.appendChild(canvas);
		document.getElementById("containermenu").appendChild(container);
		ctx.beginPath();
		ctx.rect(0, 0, 80, 45);
		ctx.fillStyle = "#000";
		ctx.fill();
		
		ctx.fillStyle = "#FFF";
		ctx.font = "15px Arial";
		ctx.fillText(" Add  ", 20, 20);
		ctx.fillText(" Layout ", 12, 37);
		//canvas.id = "addlayout";
		canvas.layout = false;
		canvas.onclick = addLayout;
		var hotkey = document.createElement('div');
		hotkey.title = "Keyboard hotkey value. Drag elements around to change order.";
		container.appendChild(hotkey);
	}
	
	
	function drawAddNewLayout2(){
		
		var canvas = document.createElement('canvas');
		canvas.width="80";
		canvas.height="45";
		var ctx = canvas.getContext('2d');
		var container = document.createElement('div');
		container.classList.add("inline");
		//container.classList.add("canvasContainer");
		 
		container.appendChild(canvas);
		document.getElementById("containermenu").appendChild(container);
		ctx.beginPath();
		ctx.rect(0, 0, 80, 45);
		ctx.fillStyle = "#000";
		ctx.fill(); 
		
		ctx.fillStyle = "#FFF";
		ctx.font = "15px Arial";
		ctx.fillText(" Create  ", 12, 20);
		ctx.fillText(" Layout ", 12, 37);
		//canvas.id = "addlayout";
		canvas.layout = {};
		canvas.onclick = addLayout2;
		canvas.title = "Create a new custom layout, with the visual scene editor.";
		var hotkey = document.createElement('div');
		hotkey.title = "Keyboard hotkey value. Drag elements around to change order.";
		container.appendChild(hotkey);
	}
	
	function drawAddNewLayout3(){
		
		var canvas = document.createElement('canvas');
		canvas.width="80";
		canvas.height="45";
		var ctx = canvas.getContext('2d');
		var container = document.createElement('div');
		container.classList.add("inline");
		container.classList.add("canvasContainer");
		
		var editButton = document.createElement("button");
		container.appendChild(editButton);
		container.appendChild(canvas);
		container.id = "automix"
		document.getElementById("containermenu").appendChild(container);
		ctx.beginPath();
		ctx.rect(0, 0, 80, 45);
		ctx.fillStyle = "#000";
		ctx.fill();
		
		ctx.fillStyle = "#FFF";
		ctx.font = "15px Arial";
		ctx.fillText(" Auto  ", 18, 20);
		ctx.fillText(" Mix All ", 13, 37);
		//canvas.id = "addlayout";
		canvas.layout = false;
		canvas.onclick = remoteActivate;
		canvas.title = "This layout will auto-mix all available videos into a single dynamic layout.";
		var hotkey = document.createElement('div');
		hotkey.title = "Keyboard hotkey value. Drag elements around to change order.";
		container.appendChild(hotkey);
		
		
		editButton.innerHTML = "🔧";
		editButton.classList.add("editButton");
		editButton.title = "Auto-mixer options";
		editButton.dataset.state = "inactive";
		editButton.onclick = function(){
			getById("saveAndClose").classList.remove("shake");
			document.querySelectorAll(".editButton").forEach(ele=>{
				ele.dataset.state = "inactive";
			});
			this.dataset.state = "active";
			addLayout0(this); 
		}
		
		try {
			canvasContainer.focus();
			canvasContainer.querySelector(".editButton").dataset.state = "active";
			canvasContainer.classList.remove("shake");
			setTimeout(function(canvasContainer){canvasContainer.classList.add("shake");},10,canvasContainer);
		} catch(e){}
		
	}
	
	function pullUp(event){
		this.parentNode.zIndex = parseInt(this.parentNode.zIndex || 0) + 1;
		this.parentNode.style.opacity = "0.9";
		this.parentNode.parent.style.zIndex=this.parentNode.zIndex;
		this.parentNode.dimensions = updateSize(this.parentNode);
	} 
	
	function pushDown(event){
		this.parentNode.zIndex = parseInt(this.parentNode.zIndex || 0) - 1;
		if (this.parentNode.zIndex<0){
			this.parentNode.zIndex=0;
			this.parentNode.style.opacity = "1.0";
		} else {
			this.parentNode.style.opacity = "0.9";
		}
		this.parentNode.parent.style.zIndex=this.parentNode.zIndex;
		this.parentNode.dimensions = updateSize(this.parentNode);
	}
	
	function updateSize(supercontainer){
	
		var container = supercontainer.container || supercontainer;
		supercontainer = container.parent;
		
		if (container.dimensions){
			var dimensions = container.dimensions;
		} else {
			var dimensions = document.createElement("div");
			dimensions.className = "dimensions";
			container.dimensions = dimensions;
		}
		
		dimensions.innerHTML = "";
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part";
		part.innerHTML = parseInt(supercontainer.style.width);
		part.onclick = function(){
				var value = prompt("Change the width",this.innerHTML);
				if (value!==null){
					value=parseInt(value);
				}
				if (value>=0){
					supercontainer.style.width = value+"px";
					updateSize(supercontainer);
				}
			};
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part0";
		part.innerHTML = "x";
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part";
		part.innerHTML = parseInt(supercontainer.style.height);
		part.onclick = function(){
				var value = prompt("Change the height",this.innerHTML);
				if (value!==null){
					value=parseInt(value);
				}
				if (value>=0){
					supercontainer.style.height = value+"px";
					updateSize(supercontainer);
				}
			};
			
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part0";
		part.innerText = ":";
		part.style.margin = "0px 5px";
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part";
		part.innerHTML += parseInt(supercontainer.style.left);
		part.onclick = function(){
				var value = prompt("Left offset",this.innerHTML);
				if (value!==null){
					value=parseInt(value);
				}
				if (value>=0){
					supercontainer.style.left = value+"px";
					updateSize(supercontainer);
				}
			};
		
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part0";
		part.innerHTML = "x";
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part";
		part.innerHTML += parseInt(supercontainer.style.top);
		part.onclick = function(){
				var value = prompt("Top offset",this.innerHTML);
				if (value!==null){
					value=parseInt(value);
				}
				if (value>=0){
					supercontainer.style.top = value+"px";
					updateSize(supercontainer);
				}
			};
		
		
		var part = document.createElement("div");
		dimensions.appendChild(part);
		part.className = "part0";
		part.innerHTML += " , layer: "+parseInt(container.zIndex);
		
		dimensions.style = "position:absolute;left:10px;bottom:0;max-width:250px;height:20px;";
		return dimensions;
	}
	
	function addOldElement(object){
		document.getElementById("canvas").innerHTML = "";
		
		var hh = pixelDensity;
		var ww = parseInt((pixelDensity*16/9) * (aspectRatio/(16/9)));
		
		document.documentElement.style.setProperty('--iframe-width', ww+"px");
		document.documentElement.style.setProperty('--iframe-height',hh+"px");
		
		
		for (var i=0;i<object.length;i++){
			if (object[i] == null){continue;}
			var slot = parseInt(object[i].slot) || 0;
			
			var color = colors[slot];
			
			var containerSuper = document.createElement("div");
			document.getElementById("canvas").appendChild(containerSuper);
			
			
			var container = document.createElement("div");
			containerSuper.appendChild(container);
			containerSuper.container = container;
			
			container.parent = containerSuper;
			
			container.className = "widget ui-widget-content";
			containerSuper.className = "draggable resizable";
			container.slot = slot;
			
			if ("cover" in object[i]){
				container.cover = object[i].cover || false;
			} else if ("c" in object[i]){
				container.cover = object[i].c || false;
			} else {
				container.cover = true;
			}
			container.zIndex = parseInt(object[i].zIndex) || parseInt(object[i].z) || 0;
			//container.backgroundColor = object[i].backgroundColor || "#0000";
			container.borderThickness = object[i].borderThickness || 0;
			container.animated = parseInt(object[i].animated) || 0;
			container.borderColor = object[i].borderColor || "#0000";
			container.backgroundMedia = object[i].backgroundMedia || "";
			container.foregroundMedia = object[i].foregroundMedia || "";
			container.iframeSrc = object[i].iframeSrc || "";
			container.defaultStreamID = object[i].defaultStreamID || "";
			container.margin = object[i].margin || 0;
			container.muted = object[i].muted || false;
			container.rounded = object[i].rounded || 0;
			
			var hh = pixelDensity;
			var ww = (pixelDensity*16/9) * (aspectRatio/(16/9));
			
			var yoffset = object[i].y*hh/100 || object[i].yp || 0;
			var xoffset = object[i].x*ww/100 || object[i].xp || 0;
			var w = object[i].w*ww/100 || object[i].wp || 0;
			var h = object[i].h*hh/100 || object[i].hp || 0;
			
			containerSuper.style = "z-index:"+container.zIndex+";position: absolute;left:"+xoffset+"px;top:"+yoffset+"px;width:"+w+"px;height:"+h+"px;";
			container.style = "background-color:"+color+";";
			updateElementStyle(container);
			
			
			var h3 = document.createElement("h3");
			h3.className = "ui-widget-header";
			h3.innerHTML = "drag/resize me";
			h3.title = "Drag with your mouse to move. Tip: Hold CTRL (cmd) to disable grid snapping";
			container.appendChild(h3);
			
			var button = document.createElement("button");
			//button.className = "ui-widget-header";
			button.innerHTML = "Settings";
			button.onclick = settings;
			container.appendChild(button);
			
			var button = document.createElement("button");
			//button.className = "ui-widget-header";
			button.innerHTML = "Delete";
			button.onclick = deleteElement;
			container.appendChild(button);
			
			var button = document.createElement("button");
			//button.className = "ui-widget-header";
			button.innerHTML = "Pull Front";
			button.onclick = pullUp;
			container.appendChild(button);
			
			var button = document.createElement("button");
			//button.className = "ui-widget-header";
			button.innerHTML = "Push Back";
			button.onclick = pushDown;
			container.appendChild(button);
			
			//part.onclick = function(){console.log(this.innerHTML);};
			
			var dimensions = updateSize(container);
			
			container.appendChild(dimensions);
			container.dimensions = dimensions;
			
			containerSuper.ondrag = function(e){
				updateSize(this);
			}
			containerSuper.onresize = function(e){
				updateSize(this);
			}
			
			$(function(){
				$(".draggable").draggable({ snap: true  , grid: [ 10,10 ] });
			});
			$(function(){
				$(".resizable").resizable({ snap: true , grid: [ 10, 10] });
			});
		}
   }
	
	function addElement(x=false,y=false){
	
		var eles = document.querySelectorAll(".widget");
		
		var indexs = [];
		for (var i=0;i<eles.length;i++){
			indexs.push(parseInt(eles[i].slot));
			if ("slot" in eles[i] && layoutFrames[parseInt(eles[i].slot)]) {
			  applyFrameToElement(eles[i], layoutFrames[parseInt(eles[i].slot)]);
			}
		}
		
		indexs.sort();
		var slot = 0;
		
		for (var i=0;i<indexs.length;i++){
			if (slot!=indexs[i]){
				break;
			} else {
				slot+=1;
			}
		}
		
		
		var color = colors[slot];
		
		var containerSuper = document.createElement("div");
		document.getElementById("canvas").appendChild(containerSuper);
		
		
		var container = document.createElement("div");
		containerSuper.appendChild(container);
		containerSuper.container = container;
		
		container.parent = containerSuper;
		
		container.className = "widget ui-widget-content";
		containerSuper.className = "draggable resizable";
		container.slot = slot;
		
		container.zIndex = 10;
		
		var yoffset = 20*(slot+1);
		var xoffset =  20*(slot+1);
		var w = 640;
		var h = 360;
		
		containerSuper.style = "z-index:"+container.zIndex+";position: absolute;left:"+xoffset+"px;top:"+yoffset+"px;width:"+w+"px;height:"+h+"px;";
		container.style = "background-color:"+color+";";
		
		
		var h3 = document.createElement("h3");
		h3.className = "ui-widget-header";
		h3.innerHTML = "drag/resize me";
		h3.title = "Drag with your mouse to move. Tip: Hold CTRL (cmd) to disable grid snapping";
		container.appendChild(h3);
		
		var button = document.createElement("button");
		//button.className = "ui-widget-header";
		button.innerHTML = "Settings";
		button.onclick = settings;
		container.appendChild(button);
		
		var button = document.createElement("button");
		//button.className = "ui-widget-header";
		button.innerHTML = "Delete";
		button.onclick = deleteElement;
		container.appendChild(button);
		
		var button = document.createElement("button");
		//button.className = "ui-widget-header";
		button.innerHTML = "Pull Front";
		button.onclick = pullUp;
		container.appendChild(button);
		
		var button = document.createElement("button");
		//button.className = "ui-widget-header";
		button.innerHTML = "Push Back";
		button.onclick = pushDown;
		container.appendChild(button);
		
		var dimensions = updateSize(container);
			
		container.appendChild(dimensions);
		container.dimensions = dimensions;
		
		containerSuper.ondrag = function(e){
			updateSize(this);
		}
		containerSuper.onresize = function(e){
			updateSize(this);
		}
		
		$(function(){
			$(".draggable").draggable({ snap: true  , grid: [ 10,10 ] });
		});
		$(function(){
			$(".resizable").resizable({ snap: true , grid: [ 10, 10] });
		});
		
		requestFramesBySlot();
    }
	
	function updateElementStyle(container) {
		
		if (container.text) {
			if (!container.textElement) {
				container.textElement = document.createElement("div");
				container.textElement.className = "textOverlay";
				container.appendChild(container.textElement);
			}
			
			container.textElement.innerText = container.text;
			container.textElement.style.color = container.textColor || "#ffffff";
			container.textElement.style.fontSize = container.fontSize || "24px";
			container.textElement.style.fontFamily = container.fontFamily || "Arial, sans-serif";
			container.textElement.style.textAlign = container.textAlign || "center";
			container.textElement.style.position = "absolute";
			container.textElement.style.width = "100%";
			container.textElement.style.top = container.textPosition || "50%";
			container.textElement.style.transform = "translateY(-50%)";
			container.textElement.style.zIndex = "10";
			
			if (container.textBackground) {
				container.textElement.style.backgroundColor = container.textBackground;
				container.textElement.style.padding = "10px";
			}
		} else if (container.textElement) {
			container.textElement.remove();
			delete container.textElement;
		}
		
		return; // I don't want to use this as its currented borked
		
		// Get styling properties
		const margin = parseInt(container.margin) || 0;
		const borderThickness = parseInt(container.borderThickness) || 0;
		const borderColor = container.borderColor || "#0000";
		const rounded = parseInt(container.rounded) || 0;

		// Apply the additional style properties - using proper template literals
		if (margin) {
			container.style.margin = `${margin}px`;
		}

		if (borderThickness) {
			container.style.border = `${borderThickness}px solid ${borderColor}`;
		} else {
			container.style.border = "none";
		}

		if (rounded) {
			container.style.borderRadius = `${rounded}px`;
		}

		container.style.boxSizing = "border-box";
	}
   
    function combinedLayout(layout){
		var combined = {};
		for (var i=0;i<layout.length;i++){
			if (!layout[i]){continue;}
			var stream = null;
			if ("slot" in layout[i]){
				try {
					stream = guestPositions[parseInt(layout[i].slot)+1]; // slot 1 is index of 0, but slot 0 is considered NULL; I need to stream line this a bit
				} catch(e){
					errorlog(e);
					stream = null;
				}
			}
			if (!stream){
				//if (layout[i].defaultStreamID){
				//	combined[layout[i].defaultStreamID] = layout[i];
				//} else 
				if (combined[""]){
					combined[""].push(layout[i]);
				} else {
					combined[""] = [layout[i]];
				}
			} else {
				combined[stream] = layout[i];
			}
		}
		return combined;
	}
	
	function checkType(value) {
	  if (Array.isArray(value)) {
		return 'Array';
	  } else if (typeof value === 'object' && value !== null) {
		return 'Object';
	  } else {
		return 'Neither an Array nor an Object';
	  }
	}
   
    function remoteActivate(event=null, layout=null, fake=false){
   
		if (event && event.target && ("layout" in event.target) && layout===null){
			layout = event.target.layout;
			var layoutButtons = document.querySelectorAll(".pressed");
			for (var i = 0;i<layoutButtons.length;i++){
				layoutButtons[i].classList.remove("pressed");
			}
			event.target.parentNode.classList.add("pressed");
		} else if (layout){
			var layoutButtons = document.querySelectorAll(".pressed");
			for (var i = 0;i<layoutButtons.length;i++){
				layoutButtons[i].classList.remove("pressed");
			}
		}
		
		log(layout);
		lastLayoutRaw = layout;
		
		var combined = false;
		if (layout){
			try{
				layout = JSON.parse(layout);
			} catch(e){}
			combined = combinedLayout(layout);
		} else if (currentLayout && (layout===null)){
			combined = currentLayout;
		} else {
			currentLayout = combined; // global current state
		}
		
		lastLayout = {"scene":"0", "layout":combined};
		
		if (fake){return;}
		
		if (event && event.target && event.target.obsSceneName && syncOBS){
			var obsCommand = {"action": "setCurrentScene", "value": event.target.obsSceneName};
			log({"scene":"0", "layout":combined, "obsCommand": obsCommand});
			iframe.contentWindow.postMessage({"scene":"0", "layout":combined, "obsCommand": obsCommand}, new URL(iframe.src, location.href).origin);
		} else {
			log({"scene":"0", "layout":combined});
			iframe.contentWindow.postMessage({"scene":"0", "layout":combined}, new URL(iframe.src, location.href).origin);
		}
	}
	
	function deleteElement(event){
		this.parentNode.remove();
	}
	
	function openMediaSearch(targetFieldId) {
		var modal = document.getElementById('mediaSearchModal');
		modal.classList.remove("hidden");
		modal.dataset.targetField = targetFieldId;
		
		document.getElementById('searchResults').innerHTML = '';
		document.getElementById('searchQuery').value = '';
		
		document.getElementById('searchButton').onclick = function() {
			searchTenor();
		};
		
		document.getElementById('searchQuery').onkeypress = function(e) {
			if (e.key === 'Enter') {
				searchTenor();
			}
		};
	}
	
	function searchTenor() {
		var query = document.getElementById('searchQuery').value.trim();
		if (!query) return;
		
		var resultsContainer = document.getElementById('searchResults');
		resultsContainer.innerHTML = '<div style="width:100%; text-align:center;">Loading...</div>';
		
		// Use Tenor API v2
		var apiKey = "AIzaSyDuGQRHdrPZpueBXh_X6wkgLAUOlHZZMr8"; // steves key restricted to this website
		var limit = 15;
		
		fetch(`https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query)}&key=${apiKey}&limit=${limit}`)
			.then(response => response.json())
			.then(data => {
				resultsContainer.innerHTML = '';
				
				if (!data.results || data.results.length === 0) {
					resultsContainer.innerHTML = '<div style="max-width:100%; max-height: 600px; text-align:center;">No results found</div>';
					return;
				}
				
				data.results.forEach(item => {
					var imgContainer = document.createElement('div');
					imgContainer.style = "flex-basis: 20%; padding: 5px; box-sizing: border-box; max-width:100%;max-height:100%;";
					
					var img = document.createElement('img');
					img.src = item.media_formats.tinygif.url;
					img.alt = item.content_description;
					img.style = "width: 100%; cursor: pointer; border-radius: 5px; max-height: 400px; object-fit: contain;";
					img.dataset.url = item.media_formats.gif.url;
					
					img.onclick = function() {
						var targetFieldId = document.getElementById('mediaSearchModal').dataset.targetField;
						var targetField = document.getElementById(targetFieldId);
						targetField.value = this.dataset.url;
						
						// Trigger the change event to update the parent property
						const e = new Event("change");
						targetField.dispatchEvent(e);
						
						// Highlight the updated field
						targetField.classList.remove("updated");
						setTimeout(function() {
							targetField.classList.add("updated");
						}, 10);
						
						// Close the modal
						document.getElementById('mediaSearchModal').classList.add("hidden");
					};
					
					imgContainer.appendChild(img);
					resultsContainer.appendChild(imgContainer);
				});
			})
			.catch(error => {
				console.error('Error searching Tenor:', error);
				resultsContainer.innerHTML = '<div style="width:100%; text-align:center;">Error searching. Please try again.</div>';
			});
	}
   
function settings() {
  var parent = this.parentNode;
  
  if (parent.setting) {
    parent.setting.classList.toggle("hidden");
    return;
  }
  
  var setEle = document.createElement("div");
  setEle.parent = parent;
  parent.setting = setEle;
  parent.parent.appendChild(setEle);
  setEle.className = "settings";
  
  // Build settings UI
  setEle.innerHTML = `
    <div class="tab-container">
      <div class="tab active" data-tab="basic">Basic</div>
      <div class="tab" data-tab="appearance">Appearance</div>
      <div class="tab" data-tab="text">Text</div>
    </div>
    
    <div class="tab-content active" data-tab="basic">
      <div class="settings-section">
        <h3>Source Options</h3>
        <div class="settings-row">
          <div class="settings-label" title="If no video stream is present, load the specified website here as an IFRAME instead">IFrame URL</div>
          <div class="settings-field">
            <input id="iframeSrc" placeholder="URL" style="width: 100%;">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label" title="Set a background image for this space">Background Image</div>
          <div class="settings-field">
            <input id="backgroundImageURL" placeholder="URL" style="width: 100%;">
            <button class="search-btn" title="Search for GIFs">🔍</button>
          </div>
        </div>
        
        <div class="settings-row">
          <button class="gallery-btn">Select a background image from our gallery</button>
        </div>
        
        <div class="hidden" id="imageCarousel"></div>
        
        <div class="settings-row">
          <div class="settings-label" title="Add an image overlay; it would make sense if its a transparent image">Overlay Image</div>
          <div class="settings-field">
            <input id="foregroundImageURL" placeholder="URL" style="width: 100%;">
            <button class="search-btn" title="Search for GIFs">🔍</button>
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label" title="If the specified stream is connected, and both it and this element are unassigned, load that stream here.">Default Stream ID</div>
          <div class="settings-field">
            <input id="defaultStreamID" style="width: 100%;">
          </div>
        </div>
      </div>
    </div>
    
    <div class="tab-content" data-tab="appearance">
      <div class="settings-section">
        <h3>Border & Spacing</h3>
        <div class="settings-row">
          <div class="settings-label">Border Thickness</div>
          <div class="settings-field">
            <input id="borderThickness" type="number" min="0" style="width: 70px;">
            <span style="margin-left: 5px;">px</span>
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Border Color</div>
          <div class="settings-field">
            <input id="colorValue" type="text" style="width: 80px;">
            <input id="colorPicker" type="color">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Margin</div>
          <div class="settings-field">
            <input id="margin" type="number" min="0" style="width: 70px;">
            <span style="margin-left: 5px;">px</span>
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Rounded Edges</div>
          <div class="settings-field">
            <input id="rounded" type="number" min="0" style="width: 70px;">
            <span style="margin-left: 5px;">px</span>
          </div>
        </div>
      </div>
      
      <div class="settings-section">
        <h3>Media Options</h3>
        <div class="settings-row">
          <div class="settings-label" title="This applies to the background image and video element.">Media fully cover area</div>
          <div class="settings-field">
            <input id="coverMedia" type="checkbox">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Animated transitions</div>
          <div class="settings-field">
            <input id="animatedCheck" type="checkbox">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Animation Speed</div>
          <div class="settings-field">
            <input id="animationSpeed" type="number" min="0" style="width: 70px;">
            <span style="margin-left: 5px;">ms</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="tab-content" data-tab="text">
      <div class="settings-section">
        <h3>Text Settings</h3>
        <div class="settings-row">
          <div class="settings-label">Text Overlay</div>
          <div class="settings-field">
            <input id="textOverlay" placeholder="Text to display" style="width: 100%;">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Text Color</div>
          <div class="settings-field">
            <input id="textColorValue" type="text" style="width: 80px;">
            <input id="textColorPicker" type="color">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Font Size</div>
          <div class="settings-field">
            <input id="fontSize" type="text" style="width: 80px;">
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Font Family</div>
          <div class="settings-field">
            <select id="fontFamily" style="width: 100%;">
              <option value="Arial">Arial</option>
              <option value="Verdana">Verdana</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Tahoma">Tahoma</option>
              <option value="Trebuchet MS">Trebuchet MS</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier New</option>
              <option value="Sora">Sora</option>
            </select>
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Text Position</div>
          <div class="settings-field">
            <select id="textPosition" style="width: 100%;">
              <option value="10%">Top</option>
              <option value="50%">Middle</option>
              <option value="95%">Bottom</option>
            </select>
          </div>
        </div>
        
        <div class="settings-row">
          <div class="settings-label">Text Background</div>
          <div class="settings-field">
            <input id="textBgValue" type="text" style="width: 80px;">
            <input id="textBgPicker" type="color">
          </div>
        </div>
      </div>
    </div>
    
    <div class="footer-buttons">
      <button class="action-btn">Save</button>
    </div>
  `;
  
  // Initialize tabs
  var tabs = setEle.querySelectorAll('.tab');
  tabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
      // Remove active class from all tabs
      tabs.forEach(function(t) {
        t.classList.remove('active');
      });
      
      // Hide all tab content
      setEle.querySelectorAll('.tab-content').forEach(function(content) {
        content.classList.remove('active');
      });
      
      // Add active class to clicked tab
      this.classList.add('active');
      
      // Show corresponding tab content
      var tabName = this.getAttribute('data-tab');
      setEle.querySelector(`.tab-content[data-tab="${tabName}"]`).classList.add('active');
    });
  });
  
  // Set current values
  setEle.querySelector('#iframeSrc').value = parent.iframeSrc || '';
  setEle.querySelector('#backgroundImageURL').value = parent.backgroundMedia || '';
  setEle.querySelector('#foregroundImageURL').value = parent.foregroundMedia || '';
  setEle.querySelector('#defaultStreamID').value = parent.defaultStreamID || '';
  setEle.querySelector('#borderThickness').value = parent.borderThickness || 0;
  setEle.querySelector('#margin').value = parent.margin || 0;
  setEle.querySelector('#colorValue').value = parent.borderColor || '#0000';
  setEle.querySelector('#colorPicker').value = parent.borderColor || '#0000';
  setEle.querySelector('#rounded').value = parent.rounded || 0;
  
  var coverCheck = setEle.querySelector('#coverMedia');
  if ("cover" in parent) {
    coverCheck.checked = parent.cover || false;
  } else {
    coverCheck.checked = true;
  }
  
  var animatedCheck = setEle.querySelector('#animatedCheck');
  var animationSpeed = setEle.querySelector('#animationSpeed');
  
  if (parent.animated === true) {
    parent.animated = 300;
  }
  
  if (parent.animated) {
    animatedCheck.checked = true;
    animationSpeed.value = parent.animated;
    animationSpeed.disabled = false;
  } else {
    animatedCheck.checked = false;
    animationSpeed.value = 300;
    animationSpeed.disabled = true;
  }
  
  setEle.querySelector('#textOverlay').value = parent.text || '';
  setEle.querySelector('#textColorValue').value = parent.textColor || '#ffffff';
  setEle.querySelector('#textColorPicker').value = parent.textColor || '#ffffff';
  setEle.querySelector('#fontSize').value = parent.fontSize || '24px';
  
  var fontFamilySelect = setEle.querySelector('#fontFamily');
  fontFamilySelect.value = parent.fontFamily || 'Arial';
  
  var textPositionSelect = setEle.querySelector('#textPosition');
  textPositionSelect.value = parent.textPosition || '50%';
  
  setEle.querySelector('#textBgValue').value = parent.textBackground || '';
  setEle.querySelector('#textBgPicker').value = parent.textBackground || '#000000';
  
  // Event handlers
  setEle.querySelector('#iframeSrc').onchange = function() {
    parent.iframeSrc = this.value;
  };
  
  setEle.querySelector('#backgroundImageURL').onchange = function() {
    parent.backgroundMedia = this.value;
  };
  
  setEle.querySelector('#foregroundImageURL').onchange = function() {
    parent.foregroundMedia = this.value;
  };
  
  setEle.querySelector('#defaultStreamID').onchange = function() {
    parent.defaultStreamID = this.value;
  };
  
  setEle.querySelector('#borderThickness').onchange = function() {
    parent.borderThickness = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#margin').onchange = function() {
    parent.margin = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#colorValue').onchange = function() {
    parent.borderColor = this.value;
    setEle.querySelector('#colorPicker').value = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#colorPicker').onchange = function() {
    parent.borderColor = this.value;
    setEle.querySelector('#colorValue').value = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#rounded').onchange = function() {
    parent.rounded = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#coverMedia').onchange = function() {
    parent.cover = this.checked;
  };
  
  animatedCheck.onchange = function() {
    if (this.checked) {
      animationSpeed.disabled = false;
      parent.animated = animationSpeed.value || 300;
    } else {
      animationSpeed.disabled = true;
      parent.animated = 0;
    }
  };
  
  animationSpeed.onchange = function() {
    if (animatedCheck.checked) {
      parent.animated = this.value;
    }
  };
  
  setEle.querySelector('#textOverlay').onchange = function() {
    parent.text = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#textColorValue').onchange = function() {
    parent.textColor = this.value;
    setEle.querySelector('#textColorPicker').value = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#textColorPicker').onchange = function() {
    parent.textColor = this.value;
    setEle.querySelector('#textColorValue').value = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#fontSize').onchange = function() {
    parent.fontSize = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#fontFamily').onchange = function() {
    parent.fontFamily = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#textPosition').onchange = function() {
    parent.textPosition = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#textBgValue').onchange = function() {
    parent.textBackground = this.value;
    setEle.querySelector('#textBgPicker').value = this.value;
    updateElementStyle(parent);
  };
  
  setEle.querySelector('#textBgPicker').onchange = function() {
    parent.textBackground = this.value;
    setEle.querySelector('#textBgValue').value = this.value;
    updateElementStyle(parent);
  };
  
  // Gallery button
  setEle.querySelector('.gallery-btn').onclick = function() {
    this.style.display = 'none';
    var carousel = setEle.querySelector('#imageCarousel');
    carousel.classList.remove("hidden");
    fetch('./media/backgrounds/data.json')
      .then(response => response.json())
      .then(data => {
        data.forEach(item => {
          let img = document.createElement('img');
          img.src = "./media/backgrounds/"+item.thumbnail;
          img.alt = 'Thumbnail';
          img.dataset.url = "./media/backgrounds/"+item.original;
          img.style.maxWidth = '80px';
          img.style.margin = '5px';
          img.style.cursor = 'pointer';
          carousel.appendChild(img);
          img.onclick = function(){
            setEle.querySelector('#backgroundImageURL').value = this.dataset.url;
            setEle.querySelector('#backgroundImageURL').classList.remove("updated");
            setTimeout(function(button){
              button.classList.add("updated");
            }, 10, setEle.querySelector('#backgroundImageURL'));
            const e = new Event("change");
            setEle.querySelector('#backgroundImageURL').dispatchEvent(e);
          }
        });
      })
      .catch(error => console.error('Error loading data:', error));
  };
  
  // GIF search buttons
  var searchButtons = setEle.querySelectorAll('.search-btn');
  searchButtons[0].onclick = function() {
    openMediaSearch("backgroundImageURL");
  };
  searchButtons[1].onclick = function() {
    openMediaSearch("foregroundImageURL");
  };
  
  // Save button
  setEle.querySelector('.action-btn').onclick = function() {
    setEle.classList.add("hidden");
    updateElementStyle(parent);
  };
  
  setEle.classList.remove("hidden");
  
  setTimeout(function() {
	  const rect = setEle.getBoundingClientRect();
	  const viewportHeight = window.innerHeight;
	 // const viewportWidth = window.innerWidth;
	  
	  // Check if the panel extends beyond the bottom of the viewport
	  if (rect.bottom > viewportHeight) {
		const newTop = Math.max(10, viewportHeight - rect.height - 620); // Keep at least 10px from top
		setEle.style.top = newTop + 'px';
	  }
	  
	}, 0);
}
	
	function copyJSON(){
		var layout = [];
		
		var compute = window.getComputedStyle(document.getElementById("canvas"));
		
		var hh = parseInt(compute.height);
		var ww = parseInt(compute.width);
		
		
		var eles = document.querySelectorAll(".widget");
		for (var i=0;i<eles.length;i++){
			compute = window.getComputedStyle(eles[i].parent);
			var ele = {};
			
			if (absolutePixel){
				ele.wp = parseFloat(compute.width);
				ele.hp = parseFloat(compute.height);
				ele.xp = parseFloat(compute.left);
				ele.yp = parseFloat(compute.top);
			} else {
				ele.w = parseFloat(compute.width)/ww*100;
				ele.h = parseFloat(compute.height)/hh*100;
				ele.x = parseFloat(compute.left)/ww*100;
				ele.y = parseFloat(compute.top)/hh*100;
			}
			
			try {
				ele.z = parseInt(eles[i].zIndex) || 0;
			
			    ele.slot = parseInt(eles[i].slot) || i;
				ele.cover = eles[i].cover || false;
				
				if ("cover" in eles[i]){
					ele.cover = eles[i].cover || false;
				} else {
					ele.cover = true;
				}
				
				//ele.backgroundColor = eles[i].backgroundColor || "#000";
				ele.borderThickness = parseInt(eles[i].borderThickness) || 0;
				ele.animated = eles[i].animated || 0;
				ele.borderColor = eles[i].borderColor || "#0000";
				ele.backgroundMedia = eles[i].backgroundMedia || "";
				ele.foregroundMedia = eles[i].foregroundMedia || "";
				ele.iframeSrc = eles[i].iframeSrc || "";
				ele.defaultStreamID = eles[i].defaultStreamID || "";
				ele.margin = parseInt(eles[i].margin) || 0;
				ele.rounded = parseInt(eles[i].rounded) || 0;
				ele.muted = eles[i].muted || false;
			} catch(e){errorlog(e);}
			layout.push(ele);
		}
		log(layout);
		
		var combined = combinedLayout(layout);
		
		const isLayout = !document.getElementById('dataToggle').checked;
		const data = isLayout ? layout : combined;
		
		document.getElementById('toggleLabel').textContent = isLayout ? 'Layout' : 'Combined';
		
		const jsonVersion = JSON.stringify(data);
		document.getElementById('jsonExport').value = jsonVersion;
		
		const base64Version = btoa(jsonVersion);
		document.getElementById('base64Export').value = base64Version;
		
		const urlEncodedExport = encodeURIComponent(JSON.stringify(data));
		document.getElementById('urlEncodedExport').value = urlEncodedExport;
		
		document.getElementById("exportModal").classList.remove("hidden");
	}

	function copyToClipboard(elementId) {
		const copyText = document.getElementById(elementId);
		copyText.select();
		copyText.setSelectionRange(0, 99999); // For mobile devices
		document.execCommand("copy");
		
		// Optional: Show a message that the text was copied
		alert("Copied to clipboard");
	}

	function copyToClipboard(elementId) {
		const copyText = document.getElementById(elementId);
		copyText.select();
		copyText.setSelectionRange(0, 99999); // For mobile devices
		document.execCommand("copy");
		
		alert("Copied to clipboard");
	}

	function closeExportModal() {
		document.getElementById("exportModal").classList.add("hidden");
	}
	
	function setobsSceneName() {
		var currentSceneName = "";
		var isAutoMixer = document.getElementById("containerMenu0").classList.contains("hFadeIn");
		
		if (isAutoMixer) {
			// Get the current obsSceneName for auto mixer
			currentSceneName = document.getElementById("automix").querySelector("canvas").obsSceneName || "";
		} else {
			// Get the current obsSceneName for custom layout
			currentSceneName = document.getElementById("canvas").obsSceneName || "";
		}

		var obsSceneName = prompt("Enter the OBS Scene name to link to this layout", currentSceneName);
		
		if (obsSceneName !== null) {
			if (isAutoMixer) {
				// Set obsSceneName for auto mixer
				document.getElementById("automix").querySelector("canvas").obsSceneName = obsSceneName;
			} else {
				// Set obsSceneName for custom layout
				document.getElementById("canvas").obsSceneName = obsSceneName;
			}
		}
	}
  
	function saveScene(makenew=false, event=null){
		console.log("saveScene", makenew);
		var scene = [];
		
		var compute = window.getComputedStyle(document.getElementById("canvas"));
		
		var hh = parseInt(compute.height);
		var ww = parseInt(compute.width);
		
		var eles = document.querySelectorAll(".widget");
		for (var i=0;i<eles.length;i++){
			var ele = {};
			
			if (absolutePixel){
				ele.wp = parseFloat(eles[i].parent.style.width) || 0;
				ele.hp = parseFloat(eles[i].parent.style.height) || 0;
				ele.xp = parseFloat(eles[i].parent.style.left) || 0;
				ele.yp = parseFloat(eles[i].parent.style.top) || 0;
			} else {
				ele.w = parseFloat(eles[i].parent.style.width)/ww*100 || 0;
				ele.h = parseFloat(eles[i].parent.style.height)/hh*100 || 0;
				ele.x = parseFloat(eles[i].parent.style.left)/ww*100 || 0;
				ele.y = parseFloat(eles[i].parent.style.top)/hh*100 || 0;
			}
			
			//ele.w = parseFloat(eles[i].style.width)/ww*100;
			//ele.h = parseFloat(eles[i].style.height)/hh*100;
			//ele.x = parseFloat(eles[i].style.left)/ww*100;
			//ele.y = parseFloat(eles[i].style.top)/hh*100;
			
			try {
				if ("slot" in eles[i]){
					ele.slot = parseInt(eles[i].slot);
				}
				if ("cover" in eles[i]){
					ele.cover = eles[i].cover || false;
				} else {
					ele.cover = true;
				}
				ele.zIndex = parseInt(eles[i].zIndex) || 0;
				
				//ele.backgroundColor = eles[i].backgroundColor || "#000";
				ele.borderThickness = parseInt(eles[i].borderThickness) || 0;
				ele.animated = eles[i].animated || 0;
				ele.borderColor = eles[i].borderColor || "#0000";
				ele.backgroundMedia = eles[i].backgroundMedia || "";
				ele.foregroundMedia = eles[i].foregroundMedia || "";
				ele.iframeSrc = eles[i].iframeSrc || "";
				ele.defaultStreamID = eles[i].defaultStreamID || "";
				ele.margin = parseInt(eles[i].margin) || 0;
				ele.rounded = parseInt(eles[i].rounded) || 0;
				ele.muted = eles[i].muted || false;
				
				ele.text = eles[i].text || "";
				ele.textColor = eles[i].textColor || "#ffffff";
				ele.fontSize = eles[i].fontSize || "24px";
				ele.fontFamily = eles[i].fontFamily || "Arial";
				ele.textPosition = eles[i].textPosition || "50%";
				ele.textBackground = eles[i].textBackground || "";
			} catch(e){errorlog(e);}
			
			scene.push(ele);
			//scene[sid] = ele;
		}
		log(scene);
		
		if (makenew){
			var canvasContainer = drawLayout(scene); 
			popupMessage(event, "Saved as a new scene");
			
			document.querySelectorAll(".editButton").forEach(ele=>{
				ele.dataset.state = "inactive";
			});
			try {
				canvasContainer.focus();
				canvasContainer.querySelector(".editButton").dataset.state = "active";
				canvasContainer.classList.remove("shake");
				setTimeout(function(canvasContainer){canvasContainer.classList.add("shake");},10,canvasContainer);
			} catch(e){}
			
		} else {
			var sceneName = document.getElementById("canvas").sceneName || parseInt(Math.random()*1000000000);
			
			var isAutoMixer = document.getElementById("containerMenu0").classList.contains("hFadeIn");
			if (isAutoMixer) {
				// Save auto mixer settings
				var autoMixCanvas = document.getElementById("automix").querySelector("canvas");
				var obsSceneName = autoMixCanvas.obsSceneName || "";
			//drawLayout(scene, sceneName, obsSceneName);
			} else {
				var obsSceneName = document.getElementById("canvas").obsSceneName || "";
				log("'sceneName: "+sceneName+", "+obsSceneName);
				//drawLayout(scene, sceneName, obsSceneName);
			}
			drawLayout(scene, sceneName, obsSceneName);
			popupMessage(event, "Layout saved");
		}
		
		saveSession();
	}
	
	function removeScene(){
		var sceneName = document.getElementById("canvas").sceneName || false;
		if (sceneName){
			var eles = document.getElementById("containermenu").children;
			for (var i =0;i<eles.length;i++){ // replace if existing
				var t = eles[i].querySelector("canvas");
				if (t && t.sceneName && (t.sceneName ==sceneName)){
					t.parentNode.remove();
					break
				}
			}
		}
		popupMessage(event, "Layout removed");
		closeScene();
		saveSession();
	}
	
	function saveSession(){ 
		var layouts = document.querySelectorAll(".canvasContainer>canvas");
		savedSession.layouts = [];
		savedSession.settings = {};
		savedSession.settings.updateOnSlotChange = updateOnSlotChange;
		savedSession.settings.assignSlotToGuest = assignSlotToGuest;
		savedSession.settings.toggleLabel = toggleLabel;
		savedSession.settings.toggleBroadcast = toggleBroadcast;
		savedSession.settings.obfuscateInvites = obfuscateInvites;
		savedSession.settings.additionalParams = additionalParams;
		savedSession.settings.syncOBS = syncOBS;
		savedSession.settings.remoteSyncOBS = remoteSyncOBS;
		savedSession.settings.aspectRatio = aspectRatio;
		savedSession.settings.pixelDensity = pixelDensity;
		savedSession.settings.absolutePixel = absolutePixel;
		savedSession.settings.showDirector = showDirector;
		//savedSession.settings.autoMixerSceneName = autoMixerSceneName;
		savedSession.settings.toggleEchoInvite = toggleEchoInvite;
		savedSession.settings.toggleDenoiseInvite = toggleDenoiseInvite;
		savedSession.settings.toggleAutogainInvite = toggleAutogainInvite;
		
		
		savedSession.settings.advancedMode = advancedMode;
		
		savedSession.version = 1;
		savedSession.obsScenes = [];
		
		for (var i=0;i<layouts.length;i++){
			if (!layouts[i].layout){
				document.getElementById("automix").querySelector("canvas").obsSceneName = layouts[i].obsSceneName || "";
				continue;
			}
			try {
				savedSession.layouts.push(JSON.parse(layouts[i].layout));
				var obs = layouts[i].obsSceneName || false;
				savedSession.obsScenes.push(obs);
			} catch(e){
				errorlog(e);
			}
		}
		savedSession.studioVersion = 2;
		savedSession.studioRoom = roomname || "";
		setStorage(savedSessionStorageKey || "savedSession", JSON.stringify(savedSession));
		
		if (iframe){
			if (remoteSyncOBS){
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts , obsSceneTriggers: savedSession.obsScenes}, new URL(iframe.src, location.href).origin); 
			} else {
				iframe.contentWindow.postMessage({ layouts: savedSession.layouts }, new URL(iframe.src, location.href).origin); 
			}
		}
		log(getStorage(savedSessionStorageKey || "savedSession"));
	}
	var widgetSrc = false;
	function changeAspectRatio(ar, button=false){
		if (button){
			document.querySelectorAll(".aspectbutton").forEach(ele=>{
				if (ele == button){return;}
				ele.checked = false;
				ele.value = false;
			});
		
			aspectRatio = ar;
			saveSession();
		
		}
		
		document.documentElement.style.setProperty('--aspect-ratio', ar);
		
		if (widgetSrc){
			document.documentElement.style.setProperty('--aspect-ratio-widget', ar/0.75);
		} else {
			document.documentElement.style.setProperty('--aspect-ratio-widget', ar);
		}
	}
	
	var layoutFrames = {}; // Store frames by slot ID (not index)
	var frameRequestTimer = null;

	function requestFramesBySlot() {
	  if (!iframe || !iframe.contentWindow) return;
	  
	  var eles = document.querySelectorAll(".widget");
	  for (var i = 0; i < eles.length; i++) {
		if ("slot" in eles[i] && eles[i].slot !== undefined) {
		  // Request frame for each slot's actual ID (not index)
		  iframe.contentWindow.postMessage({ 
			getSnapshotBySlot: parseInt(eles[i].slot) + 1, // Add 1 to match the slot ID system
			cib: Date.now()
		  }, new URL(iframe.src, location.href).origin);
		}
	  }
	}

	function startFrameRequests() {
	  if (frameRequestTimer) clearInterval(frameRequestTimer);
	  setTimeout(requestFramesBySlot, 200);
	  frameRequestTimer = setInterval(requestFramesBySlot, 1200);
	}

	function stopFrameRequests() {
	  if (frameRequestTimer) {
		clearInterval(frameRequestTimer);
		frameRequestTimer = null;
	  }
	}
	
	function updateElementWithFrame(slotId, frameData) {
	  var eles = document.querySelectorAll(".widget");
	  for (var i = 0; i < eles.length; i++) {
		if ("slot" in eles[i] && parseInt(eles[i].slot) === parseInt(slotId)) {
		  applyFrameToElement(eles[i], frameData);
		}
	  }
	}

	function applyFrameToElement(element, frameData) {
	  //var opacity = (element.frameOpacity || 30) / 100;
	  element.style.backgroundImage = `url(${frameData})`;
	  element.style.backgroundSize = element.cover ? 'cover' : 'contain';
	  element.style.backgroundPosition = 'center';
	  element.style.backgroundRepeat = 'no-repeat';
	  element.style.backgroundBlendMode = 'luminosity';
	  
	  updateElementStyle(element);
	}
	
	
	function changeAbsolutePosition(value, button){
		document.querySelectorAll(".absolutePosition").forEach(ele=>{
			if (ele == button){return;}
			ele.checked = false;
			ele.value = false;
		});
		absolutePixel = value;
		saveSession();
		updateLayouts();
	}
	
	function changePixelDensity(pd, button){  
		document.querySelectorAll(".pixeldensity").forEach(ele=>{
			if (ele == button){return;}
			ele.checked = false;
			ele.value = false;
		});
		pixelDensity = pd; 
		saveSession();
		
		var hh = pixelDensity;
		var ww = parseInt((pixelDensity*16/9) * (aspectRatio/(16/9)));
		
		changeAspectRatio(aspectRatio,false);
		
		document.documentElement.style.setProperty('--iframe-width', ww+"px");
		document.documentElement.style.setProperty('--iframe-height', hh+"px");
		
		updateLayouts();
		//document.getElementById('canvas').style.width = ww+"px";
		//document.getElementById('canvas').style.height = hh+"px";
		
	}
	
	//let modal = document.querySelector("#modal");
	document.querySelectorAll(".close-btn").forEach(ele2=>{
		ele2.onclick = function(){
			document.querySelectorAll(".modal").forEach(ele=>{
				ele.classList.add("hidden");
			});
		}
	});
	document.querySelectorAll(".modal").forEach(ele=>{
		ele.onclick = function(e){
			if (e.target.classList.contains("modal")){
				e.target.classList.add("hidden");
			}
		}
	});
	
	if (roomname){ 
		loadIframe();
	} else {
		document.getElementById("welcomeWindow").style.display = "block";
	}

/* ===== Original inline script boundary ===== */

(function(){
"use strict";
const $=s=>document.querySelector(s); const queryAll=s=>Array.from(document.querySelectorAll(s));
let activeLayout="teacher";
const msg=t=>{let e=$("#m2Toast");e.textContent=t;e.classList.add("show");clearTimeout(msg.t);msg.t=setTimeout(()=>e.classList.remove("show"),2200)};
const resourceState={streamIDs:new Set(),labels:new Map(),guestList:{},lastSync:null,lastError:null};
function sources(){
 const ids=new Set((Array.isArray(streamIDs)?streamIDs:[]).map(String));
 Object.values(guestPositions||{}).forEach(id=>{if(typeof id==="string"&&id)ids.add(id)});
 return Array.from(ids);
}
const sidebarKey="rv3-mixer2-sidebar";
function sidebarStatus(section){
 if(section==="sources"){const count=sources().length;return count?count+" منبع شناسایی‌شده":"در انتظار دریافت منبع"}
 if(section==="slots"){const count=Object.keys(guestPositions||{}).filter(k=>Number(k)>=1&&Number(k)<=5&&guestPositions[k]).length;return count+" جایگاه تخصیص‌یافته از ۵"}
 const ready=!!(typeof roomname!=="undefined"&&roomname&&String(roomname)!=="false");return ready?"لینک‌ها آماده ساخت":"پس از ورود به اتاق فعال می‌شود";
}
function updateSidebarTooltips(){queryAll(".m2-rail-button").forEach(button=>{const label=button.dataset.tooltip.split(" · ")[0];button.dataset.tooltip=label+" · "+sidebarStatus(button.dataset.section);button.title=button.dataset.tooltip;});}
function setSidebarCollapsed(collapsed,persist=true){const shell=$("#mixer2"),button=$("#m2SidebarCollapse");if(!shell||!button)return;shell.classList.toggle("sidebar-collapsed",collapsed);button.setAttribute("aria-expanded",String(!collapsed));button.setAttribute("aria-label",collapsed?"نوار تنظیمات بسته است":"بستن نوار تنظیمات");button.title=collapsed?"نوار تنظیمات بسته است":"جمع‌کردن تنظیمات";button.innerHTML=collapsed?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 5-7 7 7 7"/></svg>';if(persist){try{localStorage.setItem(sidebarKey,collapsed?"closed":"open")}catch(e){}}}
function openSidebarFor(target){setSidebarCollapsed(false);queryAll(".m2-rail-button").forEach(button=>button.setAttribute("aria-current",String(button.dataset.sidebarTarget===target)));requestAnimationFrame(()=>{const card=$("#"+target);if(card)card.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"})});}
function initSidebar(){const collapse=$("#m2SidebarCollapse");if(collapse)collapse.addEventListener("click",()=>setSidebarCollapsed(!$("#mixer2").classList.contains("sidebar-collapsed")));queryAll(".m2-rail-button").forEach(button=>button.addEventListener("click",()=>openSidebarFor(button.dataset.sidebarTarget)));let state="open";try{state=localStorage.getItem(sidebarKey)||"open"}catch(e){}setSidebarCollapsed(state==="closed",false);updateSidebarTooltips();}
function slotOwner(n){return guestPositions[n+1]||null}
const pendingSlots=new Set();
const pendingCallbacks=new Map();
let callbackSequence=0;
function engineOrigin(){
 if(typeof iframe==="undefined"||!iframe||!iframe.contentWindow)throw new Error("موتور تصویری در دسترس نیست.");
 return new URL(iframe.src,location.href).origin;
}
function nextCallbackId(prefix){
 callbackSequence+=1;
 return "m2-"+prefix+"-"+Date.now()+"-"+callbackSequence;
}
function sendEngineAction(action,target,value,timeout=3500){
 return new Promise((resolve,reject)=>{
  let origin;
  try{origin=engineOrigin()}catch(e){reject(e);return}
  const cib=nextCallbackId(action);
  const timer=setTimeout(()=>{pendingCallbacks.delete(cib);reject(new Error("پاسخ موتور برای فرمان "+action+" دریافت نشد."))},timeout);
  pendingCallbacks.set(cib,{kind:"command",resolve,reject,timer,action});
  try{iframe.contentWindow.postMessage({action,target:String(target),value,cib},origin)}
  catch(e){clearTimeout(timer);pendingCallbacks.delete(cib);reject(e)}
 });
}
function requestGuestList(timeout=3000){
 return new Promise((resolve,reject)=>{
  let origin;
  try{origin=engineOrigin()}catch(e){reject(e);return}
  const cib=nextCallbackId("guest-list");
  const timer=setTimeout(()=>{pendingCallbacks.delete(cib);reject(new Error("فهرست جایگاه‌ها از موتور دریافت نشد."))},timeout);
  pendingCallbacks.set(cib,{kind:"guestList",resolve,reject,timer});
  try{iframe.contentWindow.postMessage({getGuestList:true,cib},origin)}
  catch(e){clearTimeout(timer);pendingCallbacks.delete(cib);reject(e)}
 });
}
function normalizeStreamIDs(value){
 if(Array.isArray(value))return value;
 if(value&&typeof value==="object")return Object.keys(value);
 return [];
}
function syncStreamIDs(value){
 const next=Array.from(new Set(normalizeStreamIDs(value).filter(id=>typeof id==="string"&&id&&id!=="undefined"&&id!=="false").map(String)));
 streamIDs=next;
 resourceState.streamIDs=new Set(next);
 const now=Date.now();
 next.forEach(id=>sourceSeen.set(id,now));
 for(const [id,seen] of sourceSeen){
  if(now-seen>30000&&!Object.values(guestPositions||{}).includes(id))sourceSeen.delete(id);
 }
 render();
}
function syncGuestPositions(guestList){
 if(!guestList||typeof guestList!=="object")return false;
 const entries=Array.isArray(guestList)?guestList.map((guest,index)=>[String(index+1),guest]):Object.entries(guestList);
 const next={},labels=new Map();
 entries.forEach(([slot,guest])=>{
  const n=Number(slot),stream=typeof guest==="string"?guest:guest&&(guest.streamID||guest.streamId||guest.id);
  if(Number.isInteger(n)&&n>=1&&n<=5&&typeof stream==="string"&&stream.length){
   next[n]=stream;
   const label=guest&&typeof guest==="object"&&(guest.label||guest.name||guest.displayName);
   if(label)labels.set(stream,String(label));
  }
 });
 Object.keys(guestPositions).forEach(key=>delete guestPositions[key]);
 Object.assign(guestPositions,next);
 resourceState.guestList=guestList;
 resourceState.labels=labels;
 const now=Date.now();
 Object.values(next).forEach(id=>sourceSeen.set(id,now));
 render();
 return true;
}
function settlePending(cib,kind,value,error){
 if(!cib||!pendingCallbacks.has(cib))return false;
 const pending=pendingCallbacks.get(cib);
 if(kind&&pending.kind!==kind)return false;
 clearTimeout(pending.timer);pendingCallbacks.delete(cib);
 if(error)pending.reject(error);else pending.resolve(value);
 return true;
}
function handleAdapterMessage(e){
 if(typeof iframe==="undefined"||e.source!==iframe.contentWindow||!e.data||typeof e.data!=="object")return;
 const data=e.data,callback=data.callback&&typeof data.callback==="object"?data.callback:null;
 const cib=data.cib||(callback&&callback.cib);
 const result=callback&&Object.prototype.hasOwnProperty.call(callback,"result")?callback.result:data.result;
 const guestList=data.guestList||(result&&typeof result==="object"&&(result.guestList||result));
 const ids=data.streamIDs||(result&&typeof result==="object"&&result.streamIDs);
 if(ids&&(Array.isArray(ids)||typeof ids==="object")){
  syncStreamIDs(ids);
  settlePending(cib,"streamIDs",ids);
 }
 if(guestList&&typeof guestList==="object"&&(data.guestList||callback)){
  syncGuestPositions(guestList);
  settlePending(cib,"guestList",guestList);
 }
 if(cib&&pendingCallbacks.has(cib)){
  const pending=pendingCallbacks.get(cib);
  if(pending.kind==="command"){
   const failed=data.error===true||callback?.error===true||result===false||result==="fail";
   settlePending(cib,"command",data,failed?new Error(data.message||callback?.message||("موتور فرمان "+pending.action+" را نپذیرفت.")):null);
  }
 }
}
window.addEventListener("message",handleAdapterMessage);
function render(){
 const box=$("#m2Sources"),slots=$("#m2Slots");if(!box||!slots)return;
 const items=sources();box.replaceChildren();slots.replaceChildren();
 const status=$("#m2Status");if(status)status.textContent=resourceState.lastError?"خطا در همگام‌سازی منابع":resourceState.lastSync?"آخرین همگام‌سازی: "+new Date(resourceState.lastSync).toLocaleTimeString("fa-IR"):"در انتظار دریافت وضعیت موتور";
 if(!items.length){const note=document.createElement("div");note.className="note";note.textContent="هنوز منبع تصویری دریافت نشده است.";box.append(note)}
 items.forEach(id=>{
  const label=document.createElement("span");label.className="source";label.textContent=resourceState.labels.get(id)||id;label.title=resourceState.labels.has(id)?id:"شناسه منبع";box.append(label);
 });
 for(let n=0;n<=4;n++){
  const owner=slotOwner(n),busy=pendingSlots.has(n),card=document.createElement("div");card.className="m2-slot-card"+(owner?" occupied":"");
  const title=document.createElement("span");title.className="m2-slot-title";title.textContent=n===0?"جایگاه مدرس (۰)":"جایگاه "+n;
  const pick=document.createElement("select");pick.className="m2-slot-select";pick.setAttribute("aria-label","انتخاب منبع جایگاه "+n);
  const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent=owner?"منبع انتخاب‌شده":"انتخاب منبع";placeholder.disabled=!!owner;pick.append(placeholder);
  const choices=owner&&!items.includes(String(owner))?[...items,String(owner)]:items;
  choices.forEach(id=>{const option=document.createElement("option");option.value=id;option.textContent=id;pick.append(option)});
  pick.value=owner?String(owner):"";
  pick.disabled=busy;
  pick.onchange=()=>{if(pick.value)assign(n,pick.value)};
  card.append(title,pick);
  if(owner){
   const clear=document.createElement("button");clear.type="button";clear.className="m2-slot-clear";clear.title="آزادسازی جایگاه";clear.setAttribute("aria-label","آزادسازی جایگاه "+n);clear.disabled=busy;
   clear.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
   clear.onclick=()=>assign(n,null);card.append(clear);
  }
  slots.append(card);
 }
 updateSidebarTooltips();
}
function layout(type){
 const m={
 teacher:[{x:0,y:0,w:72,h:100,slot:0},{x:72,y:0,w:28,h:100,slot:1}],
 content:[{x:0,y:0,w:100,h:100,slot:1}],
 split:[{x:0,y:0,w:50,h:100,slot:0},{x:50,y:0,w:50,h:100,slot:1}],
 grid:[{x:0,y:0,w:50,h:50,slot:0},{x:50,y:0,w:50,h:50,slot:1},{x:0,y:50,w:50,h:50,slot:2},{x:50,y:50,w:50,h:50,slot:3}],
 guests:[{x:0,y:0,w:50,h:50,slot:1},{x:50,y:0,w:50,h:50,slot:2},{x:0,y:50,w:50,h:50,slot:3},{x:50,y:50,w:50,h:50,slot:4}],
 pip:[{x:0,y:0,w:100,h:100,slot:1},{x:70,y:70,w:28,h:28,z:2,slot:0}]
 };return m[type]||m.teacher;
}
function apply(type){
 activeLayout=type;
 queryAll("[data-layout]").forEach(b=>b.classList.toggle("active",b.dataset.layout===type));
 try{
  const raw=layout(type);
  currentLayout=combinedLayout(raw);
  remoteActivate({target:{}},JSON.stringify(raw));
  return true;
 }catch(e){console.error(e);msg("ارسال چیدمان انجام نشد.");return false;}
}
async function assign(slot,stream){
 const n=Number(slot),key=n+1;
 if(!Number.isInteger(n)||n<0||n>4||pendingSlots.has(n))return;
 const selected=stream?String(stream):null;
 const destinationOwner=slotOwner(n);
 if(!selected&&!destinationOwner)return;
 if(selected===destinationOwner)return;
 if(selected&&!sources().includes(selected)){msg("منبع دیگر در دسترس نیست؛ فهرست منابع را تازه‌سازی کنید.");refresh();return}
 const sourceSlot=selected?Object.keys(guestPositions).find(k=>guestPositions[k]===selected):null;
 const lockedSlots=new Set([n]);
 if(sourceSlot)lockedSlots.add(Number(sourceSlot)-1);
 if(Array.from(lockedSlots).some(index=>pendingSlots.has(index)))return;
 let displacedCleared=false;
 lockedSlots.forEach(index=>pendingSlots.add(index));render();
 try{
  if(!selected){
   await sendEngineAction("setslot",destinationOwner,0);
  }else{
   if(destinationOwner&&destinationOwner!==selected){
    await sendEngineAction("setslot",destinationOwner,0);
    displacedCleared=true;
   }
   await sendEngineAction("setslot",selected,key);
  }
  await requestGuestList();
  if(selected&&guestPositions[key]!==selected)throw new Error("موتور فرمان را تأیید کرد، اما تخصیص جدید در فهرست جایگاه‌ها تأیید نشد.");
  if(!selected&&guestPositions[key])throw new Error("موتور جایگاه را هنوز آزادشده گزارش نکرده است.");
  if(displacedCleared&&sourceSlot&&guestPositions[sourceSlot]===selected){
   throw new Error("وضعیت جابه‌جایی منابع با پاسخ موتور هم‌خوانی ندارد.");
  }
  if(apply(activeLayout))msg(selected?"تخصیص منبع تأیید شد.":"جایگاه با موفقیت آزاد شد؛ منبع در اتاق باقی ماند.");
 }catch(e){
  console.error("Mixer2 slot operation failed",e);
  if(displacedCleared&&destinationOwner){
   try{
    await requestGuestList(1800);
    const destinationStillOccupied=!!guestPositions[key];
    const ownerAlreadyRestored=Object.values(guestPositions).includes(destinationOwner);
    if(!destinationStillOccupied&&!ownerAlreadyRestored)await sendEngineAction("setslot",destinationOwner,key,2200);
   }catch(rollbackError){console.error("Slot rollback failed",rollbackError)}
  }
  try{await requestGuestList(1800)}catch(refreshError){console.error("Slot state refresh failed",refreshError)}
  msg(e.message||"تغییر جایگاه انجام نشد؛ وضعیت موتور دوباره بررسی شد.");
 }finally{
  lockedSlots.forEach(index=>pendingSlots.delete(index));render();
 }
}
function mixer2BaseURL(){
 const base=new URL("./",window.location.href);
 base.search="";base.hash="";
 return base.href;
}
async function mixer2BuildRoomLinks(){
 const guestInput=$("#m2GuestLink"),sceneInput=$("#m2SceneLink"),roomLabel=$("#m2LinkRoom");
 const copyGuest=$("#m2CopyGuest"),copyScene=$("#m2CopyScene"),openGuest=$("#m2OpenGuest"),openScene=$("#m2OpenScene");
 const rid=(typeof roomname!=="undefined"&&roomname)?String(roomname).trim():"";
 const ready=!!rid&&rid!=="false";
 [copyGuest,copyScene].forEach(b=>{if(b)b.disabled=!ready});
 [openGuest,openScene].forEach(a=>{if(a){a.classList.toggle("disabled",!ready);a.setAttribute("aria-disabled",String(!ready));a.removeAttribute("href")}});
 if(!ready){
  if(guestInput)guestInput.value="";if(sceneInput)sceneInput.value="";
  if(roomLabel)roomLabel.textContent="پس از ورود فعال می‌شود";updateSidebarTooltips();
  return;
 }
 const base=mixer2BaseURL(),room=encodeURIComponent(rid);
 let guest=base+"?room="+room;
 if($("#m2GuestBroadcast")?.checked)guest+="&layout"; else guest+="&broadcast";
 let scene=base+"?scene=0&layout&remote&showlabels&room="+room;
 if(typeof password!=="undefined"&&password){
  const pass=encodeURIComponent(String(password).trim());
  guest+="&password="+pass;scene+="&password="+pass;
 }
 if(guestInput)guestInput.value=guest;if(sceneInput)sceneInput.value=scene;
 if(roomLabel)roomLabel.textContent="اتاق: "+rid;updateSidebarTooltips();
 if(openGuest){openGuest.href=guest;openGuest.classList.remove("disabled");openGuest.setAttribute("aria-disabled","false")}
 if(openScene){openScene.href=scene;openScene.classList.remove("disabled");openScene.setAttribute("aria-disabled","false")}
}
async function mixer2CopyLink(inputId){
 const input=$(inputId);if(!input||!input.value){msg("ابتدا وارد اتاق شوید تا لینک ساخته شود.");return}
 try{
  if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(input.value)}
  else{input.focus();input.select();if(!document.execCommand("copy"))throw new Error("Clipboard copy rejected")}
  msg("لینک کپی شد.");
 }catch(e){console.error("Clipboard copy failed",e);msg("کپی خودکار انجام نشد؛ لینک را دستی انتخاب و کپی کنید.")}
}
let sourcePoll=null,sourceRefreshPromise=null,refreshQueued=false;
function requestStreamIDs(timeout=3000){
 return new Promise((resolve,reject)=>{
  let origin;
  try{origin=engineOrigin()}catch(e){reject(e);return}
  const cib=nextCallbackId("stream-ids");
  const timer=setTimeout(()=>{pendingCallbacks.delete(cib);reject(new Error("فهرست منابع از موتور دریافت نشد."))},timeout);
  pendingCallbacks.set(cib,{kind:"streamIDs",resolve,reject,timer});
  try{iframe.contentWindow.postMessage({getStreamIDs:true,cib},origin)}
  catch(e){clearTimeout(timer);pendingCallbacks.delete(cib);reject(e)}
 });
}
function requestSources(){
 if(typeof iframe==="undefined"||!iframe||!iframe.contentWindow)return Promise.resolve(false);
 if(sourceRefreshPromise){refreshQueued=true;return sourceRefreshPromise}
 sourceRefreshPromise=(async()=>{
  try{
   do{
    refreshQueued=false;
    const results=await Promise.allSettled([requestStreamIDs(),requestGuestList()]);
    const failures=results.filter(item=>item.status==="rejected");
    resourceState.lastSync=Date.now();
    resourceState.lastError=failures.length?failures.map(item=>item.reason?.message||"خطای دریافت داده").join("؛ "):null;
   }while(refreshQueued);
   return !resourceState.lastError;
  }finally{
   sourceRefreshPromise=null;
   render();
  }
 })();
 return sourceRefreshPromise;
}
function engineReady(){
 let hint=$("#m2Hint"),status=$("#m2Status");
 if(hint)hint.classList.add("off");
 if(status)status.textContent="موتور تصویری آماده است";updateSidebarTooltips();
 requestSources();
 if(sourcePoll===null)sourcePoll=setInterval(requestSources,5000);
}
function engineFailed(){let hint=$("#m2Hint"),status=$("#m2Status");if(hint){hint.textContent="بارگذاری موتور تصویری ناموفق بود. اتصال و مسیر index.html را بررسی کنید.";hint.classList.remove("off")}if(status)status.textContent="خطا در بارگذاری موتور"}
function activate(){let shell=$("#mixer2");if(!shell)return;shell.style.display="block";let c=$("#iframeContainer"),mount=$("#m2Mount");if(c&&mount&&c.parentNode!==mount)mount.append(c);let f=$("#vdoninja");if(f){let status=$("#m2Status");if(status)status.textContent="در حال بارگذاری موتور تصویری…";if(!f.dataset.m2LifecycleBound){f.dataset.m2LifecycleBound="1";f.addEventListener("load",engineReady);f.addEventListener("error",engineFailed)}try{if(f.contentDocument&&f.contentDocument.readyState==="complete")engineReady()}catch(e){}}let room=$("#m2Room");if(room)room.textContent="اتاق: "+(typeof roomname!=="undefined"&&roomname?roomname:"—");mixer2BuildRoomLinks();render()}
window.mixer2Activate=activate;window.mixer2EngineLoaded=engineReady;window.mixer2EngineFailed=engineFailed;window.mixer2RenderSources=render;

initSidebar();
$("#m2GuestBroadcast").addEventListener("change",mixer2BuildRoomLinks);
$("#m2CopyGuest").addEventListener("click",()=>mixer2CopyLink("#m2GuestLink"));
$("#m2CopyScene").addEventListener("click",()=>mixer2CopyLink("#m2SceneLink"));
queryAll("[data-layout]").forEach(b=>b.addEventListener("click",()=>apply(b.dataset.layout)));
$("#m2Apply").onclick=()=>apply(activeLayout);
async function refresh(){
 msg("در حال دریافت وضعیت منابع از موتور…");
 await requestSources();
 const ok=!!resourceState.lastSync&&!resourceState.lastError;
 msg(ok?"فهرست منابع و جایگاه‌ها همگام شد.":resourceState.lastError||"پاسخ معتبر از موتور دریافت نشد.");
 updateSidebarTooltips();
}
$("#m2Refresh").onclick=refresh;$("#m2Refresh2").onclick=refresh;
$("#m2Director").onclick=()=>{if(iframe?.contentWindow)iframe.contentWindow.postMessage({previewMode:false,layout:currentLayout},new URL(iframe.src,location.href).origin)};
$("#m2Preview").onclick=()=>{if(iframe?.contentWindow)iframe.contentWindow.postMessage({previewMode:true,layout:currentLayout},new URL(iframe.src,location.href).origin)};
$("#m2Save").onclick=()=>{try{drawLayout(layout(activeLayout));saveSession();msg("چیدمان در نشست موتور ذخیره شد.")}catch(e){console.error(e);msg("ذخیره‌سازی انجام نشد.")}};
$("#m2Theme").onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==="dark"?"light":"dark";try{localStorage.setItem("rv3-mixer2-theme",document.documentElement.dataset.theme)}catch(e){}};
$("#m2Back").onclick=()=>{if(confirm("برای خروج از استودیو صفحه بازنشانی شود؟"))location.href=location.pathname};
try{let t=localStorage.getItem("rv3-mixer2-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}
const p=new URLSearchParams(location.search);if(p.has("room")||p.has("r")||p.has("dir")||p.has("director"))activate();
})();
