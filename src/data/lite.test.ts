import test from 'node:test';
import assert from 'node:assert/strict';
import {
	LITE_CAPACITY,
	LITE_CONTAINER,
	LITE_RUN_CMD,
	LITE_VOLUME,
	liteComposeFile,
	liteImage,
	liteRunCmd,
	liteUpgradeCmd,
} from './lite.ts';
import { TBMQ_LITE_VER } from './versions.ts';

// The docs show the command in several variants. Each is built by `liteRunCmd`, and these pin the
// text a reader copies, line by line.

const RUN = 'docker run -d --name tbmq-lite --restart unless-stopped \\';
const PORTS = '  -p 1883:1883 -p 8083:8083 -p 8084:8084 \\';
const IMAGE = `thingsboard/tbmq-lite:${TBMQ_LITE_VER}`;

test('the lead command: the ports, the named volume and the released image', () => {
	assert.equal(liteRunCmd(), [RUN, PORTS, `  -v tbmq-lite:/data ${IMAGE}`].join('\n'));
	assert.equal(LITE_RUN_CMD, liteRunCmd());
});

// The backup and restore helpers address the broker by these names; they must be the ones the run command uses.
test('the container, the volume and the image the helpers use are those of the run command', () => {
	assert.equal(liteImage(), IMAGE);
	assert.equal(liteImage('<old version>'), 'thingsboard/tbmq-lite:<old version>');
	assert.ok(LITE_RUN_CMD.startsWith(`docker run -d --name ${LITE_CONTAINER} `));
	assert.ok(LITE_RUN_CMD.includes(`-v ${LITE_VOLUME}:/data `));
});

test('settings go on their own lines, between the ports and the volume', () => {
	assert.equal(
		liteRunCmd({ env: ['STORE_WAL_SYNC=always', "TBMQ_METRICS_TOKEN='a-long-random-token'"] }),
		[
			RUN,
			PORTS,
			'  -e STORE_WAL_SYNC=always \\',
			"  -e TBMQ_METRICS_TOKEN='a-long-random-token' \\",
			`  -v tbmq-lite:/data ${IMAGE}`,
		].join('\n')
	);
});

test('a host directory replaces the named volume', () => {
	assert.equal(liteRunCmd({ volume: '/srv/tbmq-lite' }), [RUN, PORTS, `  -v /srv/tbmq-lite:/data ${IMAGE}`].join('\n'));
});

test('a further mount follows the data mount, and the image moves to its own line', () => {
	assert.equal(
		liteRunCmd({ mounts: ['"$PWD/logback.xml:/config/logback.xml:ro"'] }),
		[RUN, PORTS, '  -v tbmq-lite:/data \\', '  -v "$PWD/logback.xml:/config/logback.xml:ro" \\', `  ${IMAGE}`].join(
			'\n'
		)
	);
});

test('another tag replaces the released one', () => {
	assert.equal(
		liteRunCmd({ tag: '<new version>' }),
		[RUN, PORTS, '  -v tbmq-lite:/data thingsboard/tbmq-lite:<new version>'].join('\n')
	);
});

test('the upgrade pulls the image it then runs, and replaces the container of the lead command', () => {
	assert.equal(
		liteUpgradeCmd('<new version>'),
		[
			'docker pull thingsboard/tbmq-lite:<new version>',
			'docker stop tbmq-lite',
			'docker rm tbmq-lite',
			RUN,
			PORTS,
			'  -v tbmq-lite:/data thingsboard/tbmq-lite:<new version>',
		].join('\n')
	);
});

test('the Compose file names the container and the volume as the run command does, with the same ports', () => {
	assert.equal(
		liteComposeFile({ TBMQ_ADMIN_PASSWORD: 'choose-a-strong-password' }),
		[
			'services:',
			'  tbmq-lite:',
			`    image: ${IMAGE}`,
			'    container_name: tbmq-lite',
			'    restart: unless-stopped',
			'    ports:',
			'      - "1883:1883"',
			'      - "8083:8083"',
			'      - "8084:8084"',
			'    environment:',
			'      TBMQ_ADMIN_PASSWORD: "choose-a-strong-password"',
			'    volumes:',
			'      - tbmq-lite:/data',
			'',
			'volumes:',
			'  tbmq-lite:',
			'    name: tbmq-lite',
		].join('\n')
	);
	assert.ok(!liteComposeFile().includes('environment:'), 'no environment block without settings');
});

// Each publish of the capacity workload reaches one subscriber: in + out is twice the rate in.
test('the in + out figures are twice the rates in', () => {
	const n = (v: string) => Number(v.replace(/,/g, ''));
	const { reference, bestEffort } = LITE_CAPACITY;
	assert.equal(n(reference.rateInOut), 2 * n(reference.rate));
	assert.equal(n(bestEffort.rateInOut), 2 * n(bestEffort.rate));
	assert.equal(n(reference.failedRateInOut), 2 * n(reference.failedRate));
	assert.ok(n(reference.failedRate) > n(reference.rate), 'the failed step is above the sustained rate');
	assert.equal(reference.rateInOutShort, `${n(reference.rateInOut) / 1000}K`);
});

test('the capacity clients are the publishers and subscribers together', () => {
	const n = (v: string) => Number(v.replace(/,/g, ''));
	const { clients, publishers, subscribers } = LITE_CAPACITY.workload;
	assert.equal(n(clients), n(publishers) + n(subscribers));
	assert.equal(LITE_CAPACITY.workload.publishersPerSubscriber, n(publishers) / n(subscribers));
});
