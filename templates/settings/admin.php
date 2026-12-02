<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
?>
<div class="rc-admin">
	<h3>Recall</h3>
	<p>Recall keeps flashcards and review schedules inside this Nextcloud. No external service is contacted, no AI provider is used unless one is configured in Nextcloud.</p>
	<ul>
		<li>Cards and review history stay in the database of this instance.</li>
		<li>Only the user id is stored next to a review; class dashboards show aggregates.</li>
		<li>Reminders are sent as Nextcloud notifications once a day, at the hour each user chose.</li>
		<li>Data deletion: removing a user removes their states, reviews and settings; <code>occ recall:status --purge &lt;uid&gt;</code> does it on request.</li>
	</ul>
	<p><strong>Rollen und Rechte:</strong> Lehrkräfte (Gruppen oder einzelne Konten) und die Rechte der Schülerinnen und Schüler legen Sie direkt in Recall fest:
		<a href="<?php p(\OC::$server->getURLGenerator()->linkToRoute('recall.page.index')); ?>#/admin" style="text-decoration:underline">Recall → Verwaltung öffnen</a></p>
	<p class="rc-admin-version">Version <?php p($_['recallVersion'] ?? ''); ?></p>
</div>
