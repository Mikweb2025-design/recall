<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\OCP\Util::addStyle('recall', 'recall');

/** @var string $apiBase      Absolute app base, e.g. /apps/recall/ */
/** @var string $requestToken CSRF token (empty for guest)            */
/** @var string $userId       UID of the logged-in user               */
/** @var string $lang         'en' | 'de' | 'it'                       */
/** @var string $rcTheme      Nextcloud user theme (light/dark/…)     */
$rc_apiBase = (string)($apiBase ?? '');
if ($rc_apiBase !== '' && substr($rc_apiBase, -1) !== '/') {
	$rc_apiBase .= '/';
}
$rc_requestToken = (string)($requestToken ?? '');
$rc_userId = (string)($userId ?? '');
$rc_lang = (string)($lang ?? 'de');
$rc_theme = (string)($rcTheme ?? "");

/* Nextcloud webroot ("" or "/nextcloud"), used by the OC.getRootPath fallback. */
$rc_rootPath = \OC::$WEBROOT;

$rc_config = [
	'apiBase' => $rc_apiBase,
	'requestToken' => $rc_requestToken,
	'user' => $rc_userId,
	'lang' => $rc_lang,
];
$rc_nonce = (string)($_['cspNonce'] ?? '');
?>
<div id="rc-root"
	data-api-base="<?php p($rc_apiBase); ?>"
	data-request-token="<?php p($rc_requestToken); ?>"
	data-user="<?php p($rc_userId); ?>"
	data-lang="<?php p($rc_lang); ?>"
	class="rc-root"></div>
<div id="recall-loading" class="rc-boot" aria-hidden="true">
	<span class="rc-boot-logo" aria-hidden="true"><i></i><i></i></span>
	<span class="rc-boot-text">Recall</span>
</div>
<script nonce="<?php p($rc_nonce); ?>">
(function () {
	'use strict';
	<?php echo $rc_theme ? 'document.documentElement.setAttribute("data-theme", ' . json_encode($rc_theme) . ');' : ''; ?>
	document.documentElement.lang = <?php echo json_encode($rc_lang); ?>;
	window.RC_CONFIG = <?php echo json_encode($rc_config); ?>;

	function rcHideBoot() {
		var b = document.getElementById('recall-loading');
		if (b && b.parentNode) { b.parentNode.removeChild(b); }
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', function () {
			window.setTimeout(rcHideBoot, 300);
		});
	} else {
		window.setTimeout(rcHideBoot, 300);
	}
	window.addEventListener('load', function () { window.setTimeout(rcHideBoot, 1200); });
	window.OC = window.OC || {};
	if (!window.OC.requestToken) { window.OC.requestToken = <?php echo json_encode($rc_requestToken); ?>; }
	if (!window.OC.getRootPath) {
		window.OC.getRootPath = function () {
			return <?php echo json_encode($rc_rootPath); ?>;
		};
	}
})();
</script>
