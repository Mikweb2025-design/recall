<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Command;

use OCA\Recall\Db\Store;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

class Status extends Command {
	public function __construct(private Store $store) {
		parent::__construct();
	}

	protected function configure(): void {
		$this->setName('recall:status')
			->setDescription('Shows deck, card and review counters, or purges one user (GDPR)')
			->addOption('purge', null, InputOption::VALUE_REQUIRED, 'Delete all Recall data of this user id');
	}

	protected function execute(InputInterface $input, OutputInterface $output): int {
		$purge = $input->getOption('purge');
		if (is_string($purge) && $purge !== '') {
			$this->store->purgeUser($purge);
			$output->writeln('<info>Purged all Recall data of ' . $purge . '</info>');
			return 0;
		}
		$output->writeln('<info>Recall</info>');
		foreach ($this->store->totals() as $label => $n) {
			$output->writeln(sprintf('%-8s %d', $label . ':', $n));
		}
		return 0;
	}
}
