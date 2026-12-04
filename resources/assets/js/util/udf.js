export default {
	/**
	* Formats a raw JSON string
	* @jsonData     The raw JSON string to format
	* @return       string
	**/
	formatJSONRaw( jsonData ){
		if( !jsonData.length ){ return ''; }
		try{
			return JSON.stringify( JSON.parse( jsonData ), null, 4 ).replace(/\\\\/g, "\\");
		}
		catch(e){
			return jsonData;
		}
	},
	prettifyXML(sourceXml){
		if (!sourceXml || !sourceXml.length) return '';

		var xmlDoc, parseError;
		try {
			xmlDoc = new DOMParser().parseFromString(sourceXml, 'application/xml');
			parseError = xmlDoc.querySelector('parsererror');
			if (parseError) return sourceXml;
		} catch(e) {
			return sourceXml;
		}

		var INDENT = '  ';

		function escText(str) {
			return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		}

		function escAttr(str) {
			return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
		}

		function walk(node, depth) {
			var pad = '', i;
			for (i = 0; i < depth; i++) pad += INDENT;

			// Document node (root)
			if (node.nodeType === 9) {
				var parts = [], d, c;
				for (d = 0; d < node.childNodes.length; d++) {
					c = node.childNodes[d];
					if (c.nodeType === 7) { parts.push('<?' + c.nodeName + ' ' + c.nodeValue + '?>'); }
					else if (c.nodeType === 1) { parts.push(walk(c, 0)); }
					else if (c.nodeType === 8) { parts.push(pad + '<!--' + c.textContent + '-->'); }
				}
				return parts.join('\n');
			}

			// Element node
			if (node.nodeType === 1) {
				var attrs = '', a;
				if (node.attributes && node.attributes.length) {
					for (a = 0; a < node.attributes.length; a++) {
						attrs += ' ' + node.attributes[a].name + '="' + escAttr(node.attributes[a].value) + '"';
					}
				}

				var kids = node.childNodes;
				if (!kids || kids.length === 0) {
					return pad + '<' + node.nodeName + attrs + '/>';
				}

				// Determine child content type
				var hasElements = false, k;
				for (k = 0; k < kids.length; k++) {
					if (kids[k].nodeType === 1) { hasElements = true; break; }
				}

				// Only text/CDATA children → render inline
				if (!hasElements) {
					var inline = '', t, txt;
					for (t = 0; t < kids.length; t++) {
						if (kids[t].nodeType === 4) {
							inline += '<![CDATA[' + kids[t].textContent + ']]>';
						} else if (kids[t].nodeType === 3) {
							txt = kids[t].textContent.trim();
							if (txt) inline += escText(txt);
						}
					}
					return pad + '<' + node.nodeName + attrs + '>' + inline + '</' + node.nodeName + '>';
				}

				// Has element children → format as block
				var childParts = [], k2, kid, kidTxt;
				for (k2 = 0; k2 < kids.length; k2++) {
					kid = kids[k2];
					if (kid.nodeType === 1) {
						childParts.push(walk(kid, depth + 1));
					} else if (kid.nodeType === 3) {
						kidTxt = kid.textContent.trim();
						if (kidTxt) childParts.push(pad + INDENT + escText(kidTxt));
					} else if (kid.nodeType === 4) {
						childParts.push(pad + INDENT + '<![CDATA[' + kid.textContent + ']]>');
					} else if (kid.nodeType === 8) {
						childParts.push(pad + INDENT + '<!--' + kid.textContent + '-->');
					}
				}

				if (childParts.length === 0) {
					return pad + '<' + node.nodeName + attrs + '/>';
				}

				return pad + '<' + node.nodeName + attrs + '>\n'
					+ childParts.join('\n') + '\n'
					+ pad + '</' + node.nodeName + '>';
			}

			return '';
		}

		return walk(xmlDoc, 0);
	}
}