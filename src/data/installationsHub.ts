// A relative specifier with its extension: `installationsHub.test.ts` loads this module under `node --test`.
import { DEMO_SIGNUP } from './cta-destinations.ts';

/** The ways to get a broker on the installations hub (`/installations/`), one section each. */

export interface InstallLink {
	label: string;
	href: string;
	/** Analytics id: rendered as the link's `id`, together with the `gtm_button` class. */
	id?: string;
}

/** A hosted broker to open. The row is named by the link's host, with `note` under it. */
export interface TryNowLink extends InstallLink {
	/** What runs at the host, e.g. "Public TBMQ broker". */
	note: string;
}

export interface InstallOption {
	label: string;
	note?: string;
	logo: string;
	href: string;
}

export interface InstallOptionGroup {
	title: string;
	items: InstallOption[];
}

export interface InstallAside {
	title: string;
	text: string;
	links: InstallLink[];
}

export interface InstallSection {
	id: 'live-demo' | 'tbmq' | 'tbmq-lite';
	name: string;
	label: string;
	/** The visitor's question this section answers, on the chooser at the top of the hub. */
	fit: string;
	/** Small badge beside the title, e.g. "Beta". */
	tag?: string;
	description: string;
	tile: 'tbmq' | 'tbmq-lite';
	/** Tinted full-width band instead of the plain section background. */
	band?: boolean;
	/** One "Try now" row: a hosted broker to open instead of a guide to follow. */
	tryNow?: TryNowLink;
	primary?: InstallLink;
	links: InstallLink[];
	options?: InstallOptionGroup[];
	aside?: InstallAside;
}

const logo = (name: string) => `/src/assets/images/installation/${name}`;
const PE = '/docs/pe/installation';

export const installSections: InstallSection[] = [
	{
		id: 'live-demo',
		name: 'Live demo',
		label: 'Try it now, nothing to install',
		fit: 'Just trying MQTT?',
		description: 'A public TBMQ broker at demo.tbmq.io: connect any MQTT client, or sign up to open the TBMQ UI.',
		tile: 'tbmq',
		band: true,
		tryNow: { label: 'Sign up', href: DEMO_SIGNUP, note: 'Public TBMQ broker' },
		links: [{ label: 'How to connect', href: '/live-demo/' }],
		aside: {
			title: 'Private Cloud',
			// Worded from the pricing page's Private Cloud section; claims nothing it does not.
			text: 'Your own private MQTT broker instance, hosted for you by the ThingsBoard team, so you can focus on building your solutions.',
			links: [
				{ label: 'Contact us', href: '/contact-us/?subject=TBMQ' },
				{ label: 'See plans', href: '/pricing/?section=tbmq-options&product=tbmq-private-cloud' },
			],
		},
	},
	{
		id: 'tbmq-lite',
		name: 'TBMQ Lite',
		label: 'For development, testing and small sites',
		fit: 'Developing, testing or running a small site?',
		tag: 'Beta',
		description:
			'Your own MQTT broker from one Docker command, with nothing else to set up. It runs on one machine: a laptop, a lab server or an edge gateway.',
		tile: 'tbmq-lite',
		primary: { label: 'Installation guide', href: '/docs/lite/installation/' },
		links: [
			{ label: 'Explore TBMQ Lite', href: '/product/lite/' },
			{ label: 'Compare with TBMQ', href: '/docs/lite/lite-vs-tbmq/' },
		],
		options: [
			{
				title: 'With Docker',
				items: [
					// `setup` picks the tab of the install guide's tab groups, over a choice remembered from an earlier visit.
					{
						label: 'Docker',
						logo: logo('docker-linux-mac.svg'),
						href: '/docs/lite/installation/?setup=docker#install',
					},
					{
						label: 'Docker Compose',
						logo: logo('docker-compose.svg'),
						href: '/docs/lite/installation/?setup=compose#install',
					},
				],
			},
		],
	},
	{
		id: 'tbmq',
		name: 'TBMQ',
		label: 'For production at scale',
		fit: 'Going to production at scale?',
		description:
			'High availability, and room to grow from one server to a cluster for millions of devices, with integrations for your backend. Community Edition is open source; Professional Edition adds enterprise features and support.',
		tile: 'tbmq',
		primary: { label: 'Installation guide', href: `${PE}/`, id: 'TryItNow_TBMQ_Install_PE' },
		links: [
			{ label: 'Community Edition', href: '/docs/installation/', id: 'TryItNow_TBMQ_Install_CE' },
			{ label: 'See plans', href: '/pricing/' },
			{ label: 'Explore TBMQ', href: '/product/' },
		],
		// The guides of the docs installation index (`_includes/docs/mqtt-broker/installation/index.mdx`),
		// grouped as there. `installationsHub.test.ts` fails when the two lists stop naming the same guides.
		options: [
			{
				title: 'On your servers',
				items: [
					{ label: 'Docker', note: '(Linux, macOS)', logo: logo('docker-linux-mac.svg'), href: `${PE}/docker/` },
					{ label: 'Docker', note: '(Windows)', logo: logo('docker-windows.svg'), href: `${PE}/docker-windows/` },
					// The one Community guide among Professional ones: only the open-source edition can be
					// built from the public repository, so the chip says which docs it opens.
					{
						label: 'Building from source',
						note: '(Community Edition)',
						logo: logo('sources.svg'),
						href: '/docs/installation/building-from-source/',
					},
				],
			},
			{
				title: 'As a cluster',
				items: [
					{
						label: 'Docker Compose',
						logo: logo('docker-compose.svg'),
						href: `${PE}/cluster/docker-compose-setup/`,
					},
					{ label: 'Minikube', logo: logo('minikube.svg'), href: `${PE}/cluster/minikube-cluster-setup/` },
				],
			},
			{
				title: 'In your cloud account',
				items: [
					{ label: 'AWS', logo: logo('aws.svg'), href: `${PE}/cluster/aws-cluster-setup/` },
					{ label: 'Azure', logo: logo('azure.svg'), href: `${PE}/cluster/azure-cluster-setup/` },
					{ label: 'GCP', logo: logo('gcp.svg'), href: `${PE}/cluster/gcp-cluster-setup/` },
				],
			},
			{
				title: 'With Helm',
				items: [
					{ label: 'Minikube', logo: logo('minikube.svg'), href: `${PE}/cluster/helm-cluster-setup-minikube/` },
					{ label: 'AWS EKS', logo: logo('eks.svg'), href: `${PE}/cluster/helm-cluster-setup-aws/` },
					{
						label: 'Azure AKS',
						logo: logo('azure-kubernetes.svg'),
						href: `${PE}/cluster/helm-cluster-setup-azure/`,
					},
					{ label: 'GCP GKE', logo: logo('gcp-kubernetes.svg'), href: `${PE}/cluster/helm-cluster-setup-gcp/` },
				],
			},
		],
	},
];
