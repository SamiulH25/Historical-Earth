import type { MapEntity } from '../../src/lib/types/data.js';

/** Major European wars (1600–1913) — granularity rules derived at build from theater metadata. */
export const EUROPEAN_WARS: MapEntity[] = [
	{
		id: 'war-thirty-years-war',
		type: 'war',
		name: "Thirty Years' War",
		position: { lon: 11.5, lat: 50.5 },
		validFrom: '1618-05-23',
		validTo: '1648-10-24',
		wikidataId: 'Q49951',
		card: {
			title: "Thirty Years' War",
			summary:
				"A continent-wide struggle rooted in the Holy Roman Empire's religious and constitutional crisis escalated into a general European war. France, Sweden, and the Habsburgs fought across Germany for three decades, leaving vast destruction before the Peace of Westphalia reshaped the European state system.",
			dateLabel: '23 May 1618 – 24 Oct 1648',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q49951',
			war: {
				theater: {
					bbox: [-5, 45, 25, 55],
					label: 'Holy Roman Empire and Central Europe'
				},
				belligerents: [
					{ side: 'protestant', name: 'Protestant coalition', color: '#5b8def' },
					{ side: 'catholic', name: 'Catholic / Habsburg coalition', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'tyw-bohemian',
						name: 'Bohemian Revolt',
						start: '1618-05-23',
						end: '1620-11-08',
						summary:
							'The Defenestration of Prague sparked rebellion in Bohemia; Catholic victory at White Mountain crushed the revolt.'
					},
					{
						id: 'tyw-danish',
						name: 'Danish intervention',
						start: '1625-01-01',
						end: '1629-05-22',
						summary:
							'Christian IV of Denmark entered the war before imperial armies under Wallenstein drove him from the Empire.'
					},
					{
						id: 'tyw-swedish',
						name: 'Swedish phase',
						start: '1630-07-01',
						end: '1635-05-30',
						summary:
							'Gustavus Adolphus swept through Germany until his death at Lützen; Swedish victories at Breitenfeld reshaped the war.'
					},
					{
						id: 'tyw-french',
						name: 'French intervention',
						start: '1635-05-01',
						end: '1648-10-24',
						summary:
							'France openly joined the anti-Habsburg struggle; Rocroi and Westphalia ended Habsburg dominance in Germany.'
					}
				],
				stepDays: 30
			}
		}
	},
	{
		id: 'war-english-civil-war',
		type: 'war',
		name: 'English Civil War',
		position: { lon: -1.5, lat: 52.5 },
		validFrom: '1642-08-22',
		validTo: '1651-09-03',
		wikidataId: 'Q80330',
		card: {
			title: 'English Civil War',
			summary:
				'Parliament and the Crown fought three linked conflicts over sovereignty, religion, and the limits of royal power. Parliamentary victory led to the execution of Charles I, the Commonwealth, and ultimately the restoration of monarchy under new constitutional constraints.',
			dateLabel: '22 Aug 1642 – 3 Sep 1651',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q80330',
			war: {
				theater: {
					bbox: [-6, 50, 2, 56],
					label: 'England, Scotland, Wales, and Ireland'
				},
				belligerents: [
					{ side: 'parliament', name: 'Parliamentarians', color: '#5b8def' },
					{ side: 'royalists', name: 'Royalists', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'ecw-first',
						name: 'First Civil War',
						start: '1642-08-22',
						end: '1646-05-05',
						summary:
							"Royal and parliamentary armies clashed from Edgehill to Naseby; Parliament's New Model Army broke royal power in England."
					},
					{
						id: 'ecw-second',
						name: 'Second Civil War',
						start: '1648-02-01',
						end: '1648-08-28',
						summary:
							'Royalist risings and Scottish invasion were crushed, convincing radicals that Charles I could not be trusted.'
					},
					{
						id: 'ecw-third',
						name: 'Third Civil War',
						start: '1650-06-01',
						end: '1651-09-03',
						summary:
							'Cromwell conquered Scotland and destroyed Charles II\'s army at Worcester, ending armed royalist resistance.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-franco-dutch',
		type: 'war',
		name: 'Franco-Dutch War',
		position: { lon: 4.5, lat: 51.5 },
		validFrom: '1672-04-06',
		validTo: '1678-09-17',
		wikidataId: 'Q164421',
		card: {
			title: 'Franco-Dutch War',
			summary:
				'Louis XIV invaded the Dutch Republic to seize frontier fortresses and humble the commercial rival of France. Dutch flooding, William of Orange\'s leadership, and a widening coalition checked French expansion before the Peace of Nijmegen.',
			dateLabel: '6 Apr 1672 – 17 Sep 1678',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q164421',
			war: {
				theater: {
					bbox: [-5, 48, 10, 54],
					label: 'Netherlands, Flanders, and northern France'
				},
				belligerents: [
					{ side: 'france', name: 'France', color: '#5b8def' },
					{ side: 'coalition', name: 'Dutch and allies', color: '#e07040' }
				],
				phases: [
					{
						id: 'fdw-invasion',
						name: 'French invasion',
						start: '1672-04-06',
						end: '1673-12-31',
						summary:
							'France and allies overran much of the Republic before Dutch water defenses and allied intervention stabilized the front.'
					},
					{
						id: 'fdw-counter',
						name: 'Coalition counteroffensive',
						start: '1674-01-01',
						end: '1678-09-17',
						summary:
							'Campaigns in the Spanish Netherlands and Rhine ended with French territorial gains but no Dutch collapse.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-great-turkish',
		type: 'war',
		name: 'Great Turkish War',
		position: { lon: 19.0, lat: 47.5 },
		validFrom: '1683-07-14',
		validTo: '1699-01-26',
		wikidataId: 'Q150854',
		card: {
			title: 'Great Turkish War',
			summary:
				'Ottoman armies reached the gates of Vienna before a Holy League of European powers drove them back. The war reversed Ottoman expansion in Hungary and the Balkans, setting the stage for Habsburg dominance in central Europe.',
			dateLabel: '14 Jul 1683 – 26 Jan 1699',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q150854',
			war: {
				theater: {
					bbox: [15, 40, 30, 50],
					label: 'Central Europe and the Ottoman Balkans'
				},
				belligerents: [
					{ side: 'holy-league', name: 'Holy League', color: '#5b8def' },
					{ side: 'ottomans', name: 'Ottoman Empire', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'gtw-vienna',
						name: 'Siege of Vienna',
						start: '1683-07-14',
						end: '1683-09-12',
						summary:
							'Kara Mustafa besieged Vienna; John III Sobieski\'s relief army shattered the Ottoman camp on the Kahlenberg.'
					},
					{
						id: 'gtw-reconquest',
						name: 'Reconquest of Hungary',
						start: '1684-01-01',
						end: '1697-09-11',
						summary:
							'Habsburg and allied armies retook Buda and won at Zenta, rolling back Ottoman control in the Danube basin.'
					},
					{
						id: 'gtw-karlowitz',
						name: 'Peace of Karlowitz',
						start: '1697-09-12',
						end: '1699-01-26',
						summary:
							'The Treaty of Karlowitz confirmed major Ottoman losses in Hungary, Transylvania, and the Morea.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-spanish-succession',
		type: 'war',
		name: 'War of the Spanish Succession',
		position: { lon: 2.0, lat: 48.0 },
		validFrom: '1701-05-15',
		validTo: '1714-09-07',
		wikidataId: 'Q150643',
		card: {
			title: 'War of the Spanish Succession',
			summary:
				'The death of the childless Charles II of Spain opened a struggle between Bourbon and Habsburg claimants backed by rival coalitions. Marlborough and Eugene\'s victories checked Louis XIV, and the peace allowed a Bourbon Spain while curbing French power in Europe.',
			dateLabel: '15 May 1701 – 7 Sep 1714',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q150643',
			war: {
				theater: {
					bbox: [-10, 40, 15, 52],
					label: 'Western and Central Europe'
				},
				belligerents: [
					{ side: 'grand-alliance', name: 'Grand Alliance', color: '#5b8def' },
					{ side: 'france-bourbon', name: 'France & Bourbon Spain', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'wss-opening',
						name: 'Opening campaigns',
						start: '1701-05-15',
						end: '1704-12-31',
						summary:
							'Fighting spread from Italy to the Low Countries as alliances mobilized for control of Spain and its empire.'
					},
					{
						id: 'wss-marlborough',
						name: "Marlborough's offensives",
						start: '1705-01-01',
						end: '1709-12-31',
						summary:
							'Blenheim, Ramillies, Oudenarde, and Malplaquet shattered French armies in Flanders and Bavaria.'
					},
					{
						id: 'wss-peace',
						name: 'Stalemate and peace',
						start: '1710-01-01',
						end: '1714-09-07',
						summary:
							'Allied exhaustion and internal splits slowed the war until Utrecht and Rastatt settled the succession.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-great-northern',
		type: 'war',
		name: 'Great Northern War',
		position: { lon: 25.0, lat: 58.0 },
		validFrom: '1700-02-22',
		validTo: '1721-08-30',
		wikidataId: 'Q150471',
		card: {
			title: 'Great Northern War',
			summary:
				"Charles XII of Sweden fought a coalition led by Russia, Denmark, and Saxony-Poland for Baltic supremacy. Peter the Great's victory at Poltava broke Swedish great-power status and established Russia as the dominant force in northeastern Europe.",
			dateLabel: '22 Feb 1700 – 30 Aug 1721',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q150471',
			war: {
				theater: {
					bbox: [15, 54, 35, 66],
					label: 'Baltic and Eastern Europe'
				},
				belligerents: [
					{ side: 'sweden', name: 'Sweden', color: '#5b8def' },
					{ side: 'anti-swedish', name: 'Anti-Swedish coalition', color: '#e07040' }
				],
				phases: [
					{
						id: 'gnw-swedish-rise',
						name: 'Swedish ascendancy',
						start: '1700-02-22',
						end: '1709-06-28',
						summary:
							'Charles XII stunned Denmark and Russia at Narva before marching deep into Poland and Ukraine.'
					},
					{
						id: 'gnw-poltava',
						name: 'Turning point',
						start: '1709-06-29',
						end: '1714-12-31',
						summary:
							'Poltava destroyed the main Swedish field army; Russia and allies seized the initiative in the Baltic.'
					},
					{
						id: 'gnw-conclusion',
						name: 'Final campaigns',
						start: '1715-01-01',
						end: '1721-08-30',
						summary:
							'Swedish defeats at sea and on land ended with the Treaty of Nystad and Russian control of the eastern Baltic.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-austrian-succession',
		type: 'war',
		name: 'War of the Austrian Succession',
		position: { lon: 10.0, lat: 49.0 },
		validFrom: '1740-12-16',
		validTo: '1748-10-18',
		wikidataId: 'Q150516',
		card: {
			title: 'War of the Austrian Succession',
			summary:
				'Frederick the Great\'s seizure of Silesia challenged Maria Theresa\'s succession and drew most of Europe into war. Battles from Bohemia to the Low Countries ended inconclusively, leaving Prussia with its prize and Austria weakened but intact.',
			dateLabel: '16 Dec 1740 – 18 Oct 1748',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q150516',
			war: {
				theater: {
					bbox: [-5, 45, 20, 55],
					label: 'Central and Western Europe'
				},
				belligerents: [
					{ side: 'austria', name: 'Austria & allies', color: '#5b8def' },
					{ side: 'prussia-france', name: 'Prussia, France & allies', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'was-silesia',
						name: 'Silesian campaigns',
						start: '1740-12-16',
						end: '1742-07-28',
						summary:
							'Frederick invaded Silesia; Austrian armies were outmaneuvered at Mollwitz and Chotusitz.'
					},
					{
						id: 'was-general',
						name: 'General European war',
						start: '1744-01-01',
						end: '1748-10-18',
						summary:
							'France and Britain joined the struggle; Fontenoy and Hohenfriedberg marked major set-piece battles before Aix-la-Chapelle.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-seven-years',
		type: 'war',
		name: "Seven Years' War",
		position: { lon: 10.0, lat: 51.0 },
		validFrom: '1756-05-17',
		validTo: '1763-02-15',
		wikidataId: 'Q33143',
		card: {
			title: "Seven Years' War",
			summary:
				'Often called the first world war, the conflict pitted Britain and Prussia against France, Austria, and Russia across Europe and overseas. In Europe, Frederick the Great survived by narrow margins at Rossbach and Leuthen while the peace confirmed Prussia as a great power.',
			dateLabel: '17 May 1756 – 15 Feb 1763',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q33143',
			war: {
				theater: {
					bbox: [-10, 45, 25, 55],
					label: 'European theater (Central Europe and Western fronts)'
				},
				belligerents: [
					{ side: 'britain-prussia', name: 'Britain & Prussia', color: '#5b8def' },
					{ side: 'france-austria', name: 'France, Austria & allies', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'syw-opening',
						name: 'Opening campaigns',
						start: '1756-05-17',
						end: '1757-12-31',
						summary:
							'Prussia struck Saxony; Austrian and French armies threatened Berlin before Frederick\'s stunning 1757 victories.'
					},
					{
						id: 'syw-stalemate',
						name: 'War of attrition',
						start: '1758-01-01',
						end: '1762-12-31',
						summary:
							'Brutal fighting at Prague, Zorndorf, Kunersdorf, and Minden exhausted all belligerents without a decisive knockout.'
					},
					{
						id: 'syw-peace',
						name: 'Peace of Hubertusburg',
						start: '1763-01-01',
						end: '1763-02-15',
						summary:
							'The European peace restored the pre-war status quo in Germany while confirming Prussia\'s survival.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-french-revolutionary',
		type: 'war',
		name: 'French Revolutionary Wars',
		position: { lon: 5.0, lat: 47.0 },
		validFrom: '1792-04-20',
		validTo: '1802-03-25',
		wikidataId: 'Q188559',
		card: {
			title: 'French Revolutionary Wars',
			summary:
				'Revolutionary France fought successive coalitions of European monarchies determined to restore the Bourbons. Citizen armies, mass conscription, and aggressive generals carried French arms to the Rhine, Italy, and Egypt before the Peace of Amiens paused the struggle.',
			dateLabel: '20 Apr 1792 – 25 Mar 1802',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q188559',
			war: {
				theater: {
					bbox: [-10, 40, 20, 55],
					label: 'France and Western/Central Europe'
				},
				belligerents: [
					{ side: 'france', name: 'Revolutionary France', color: '#5b8def' },
					{ side: 'coalition', name: 'First & Second Coalitions', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'frw-first-coalition',
						name: 'First Coalition',
						start: '1792-04-20',
						end: '1797-10-17',
						summary:
							'Valmy saved the Revolution; French armies overran the Low Countries and northern Italy.'
					},
					{
						id: 'frw-egypt',
						name: 'Egyptian expedition',
						start: '1798-05-19',
						end: '1801-09-02',
						summary:
							'Napoleon\'s expedition to Egypt ended in strategic failure after Abukir, though it brought France glory and looted antiquities.'
					},
					{
						id: 'frw-second-coalition',
						name: 'Second Coalition',
						start: '1799-03-01',
						end: '1802-03-25',
						summary:
							'Marengo and Hohenlinden secured French dominance in Italy and Germany before Amiens.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-napoleonic',
		type: 'war',
		name: 'Napoleonic Wars',
		position: { lon: 10.0, lat: 48.0 },
		validFrom: '1803-05-18',
		validTo: '1815-11-20',
		wikidataId: 'Q46083',
		card: {
			title: 'Napoleonic Wars',
			summary:
				'Napoleon Bonaparte led France in a series of coalitions wars that redrew the map of Europe. From Austerlitz to Leipzig, his Grande Armée dominated the continent until the Russian campaign and the Hundred Days ended at Waterloo.',
			dateLabel: '18 May 1803 – 20 Nov 1815',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q46083',
			war: {
				theater: {
					bbox: [-10, 40, 30, 55],
					label: 'European theater'
				},
				belligerents: [
					{ side: 'france', name: 'France & satellites', color: '#5b8def' },
					{ side: 'coalition', name: 'Coalition powers', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'nap-consulate',
						name: 'Consulate campaigns',
						start: '1803-05-18',
						end: '1805-12-31',
						summary:
							'Napoleon shattered the Third Coalition at Ulm and Austerlitz, dissolving the Holy Roman Empire.'
					},
					{
						id: 'nap-prussia',
						name: 'Prussian collapse',
						start: '1806-01-01',
						end: '1807-07-09',
						summary:
							'Jena-Auerstedt destroyed Prussia; Eylau and Friedland forced Russia to Tilsit.'
					},
					{
						id: 'nap-peninsula',
						name: 'Peninsular War',
						start: '1808-02-01',
						end: '1813-12-31',
						summary:
							'Spanish and British resistance bled French armies; Salamanca opened the road to Madrid.'
					},
					{
						id: 'nap-russia',
						name: 'Russian campaign',
						start: '1812-06-24',
						end: '1812-12-31',
						summary:
							'Borodino and the burning of Moscow wrecked the Grande Armée on the retreat from Russia.'
					},
					{
						id: 'nap-fall',
						name: 'Fall of Napoleon',
						start: '1813-01-01',
						end: '1815-11-20',
						summary:
							'Leipzig and the 1814 invasion of France ended the Empire; Waterloo sealed his final defeat.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-greek-independence',
		type: 'war',
		name: 'Greek War of Independence',
		position: { lon: 23.0, lat: 38.0 },
		validFrom: '1821-03-25',
		validTo: '1829-09-12',
		wikidataId: 'Q182865',
		card: {
			title: 'Greek War of Independence',
			summary:
				'Greek revolutionaries rose against Ottoman rule, inspiring philhellene volunteers and great-power intervention. Years of brutal fighting and sieges culminated in the Battle of Navarino and the establishment of an independent Greek state.',
			dateLabel: '25 Mar 1821 – 12 Sep 1829',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q182865',
			war: {
				theater: {
					bbox: [19, 35, 28, 42],
					label: 'Greece and the Aegean'
				},
				belligerents: [
					{ side: 'greeks', name: 'Greek revolutionaries', color: '#5b8def' },
					{ side: 'ottomans', name: 'Ottoman Empire', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'gwi-revolt',
						name: 'Initial revolt',
						start: '1821-03-25',
						end: '1825-12-31',
						summary:
							'Uprisings spread from the Peloponnese to the islands; Ottoman reprisals and sieges such as Missolonghi shocked Europe.'
					},
					{
						id: 'gwi-intervention',
						name: 'Great Power intervention',
						start: '1826-01-01',
						end: '1829-09-12',
						summary:
							'Egyptian intervention threatened the revolt until Britain, France, and Russia destroyed the Ottoman-Egyptian fleet at Navarino.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-italian-unification',
		type: 'war',
		name: 'Wars of Italian Unification',
		position: { lon: 12.5, lat: 42.5 },
		validFrom: '1848-03-22',
		validTo: '1871-02-12',
		wikidataId: 'Q95050',
		card: {
			title: 'Wars of Italian Unification',
			summary:
				'A series of wars and diplomatic maneuvers — the Risorgimento — forged the Kingdom of Italy from fragmented states. French, Piedmontese, and Garibaldian armies defeated Austria and the Papal States in battles from Custoza to the gates of Rome.',
			dateLabel: '22 Mar 1848 – 12 Feb 1871',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q95050',
			war: {
				theater: {
					bbox: [6, 37, 18, 47],
					label: 'Italian peninsula'
				},
				belligerents: [
					{ side: 'italian', name: 'Italian nationalists', color: '#5b8def' },
					{ side: 'austria-papal', name: 'Austria & Papal States', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'iu-1848',
						name: 'Revolutions of 1848',
						start: '1848-03-22',
						end: '1849-08-22',
						summary:
							'Popular uprisings and the First Italian War of Independence ended in Austrian restoration.'
					},
					{
						id: 'iu-piedmont',
						name: 'Piedmontese wars',
						start: '1859-04-29',
						end: '1861-03-17',
						summary:
							'French-Piedmontese victories at Magenta and Solferino expelled Austria from Lombardy; Garibaldi conquered the south.'
					},
					{
						id: 'iu-rome',
						name: 'Rome and Venetia',
						start: '1866-06-20',
						end: '1871-02-12',
						summary:
							'The Third War of Independence and the fall of Rome completed unification under the House of Savoy.'
					}
				],
				stepDays: 14
			}
		}
	},
	{
		id: 'war-crimean',
		type: 'war',
		name: 'Crimean War',
		position: { lon: 34.0, lat: 45.5 },
		validFrom: '1853-10-05',
		validTo: '1856-03-30',
		wikidataId: 'Q254106',
		card: {
			title: 'Crimean War',
			summary:
				'Britain, France, and the Ottoman Empire fought Russia over influence in the Near East and the rights of Christians in the Holy Land. Bloody battles in the Crimea and a grueling siege of Sevastopol ended with Russia\'s humiliation and the Treaty of Paris.',
			dateLabel: '5 Oct 1853 – 30 Mar 1856',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q254106',
			war: {
				theater: {
					bbox: [28, 44, 40, 48],
					label: 'Crimean peninsula and Black Sea approaches'
				},
				belligerents: [
					{ side: 'allies', name: 'Ottoman Empire & allies', color: '#5b8def' },
					{ side: 'russia', name: 'Russian Empire', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'cw-opening',
						name: 'Opening campaigns',
						start: '1853-10-05',
						end: '1854-09-30',
						summary:
							'Russia occupied the Danubian principalities; allied landings in the Crimea followed naval victories.'
					},
					{
						id: 'cw-crimea',
						name: 'Crimean campaign',
						start: '1854-09-14',
						end: '1856-03-30',
						summary:
							'Alma, Balaclava, and Inkerman preceded the year-long siege and fall of Sevastopol.'
					}
				],
				stepDays: 7
			}
		}
	},
	{
		id: 'war-austro-prussian',
		type: 'war',
		name: 'Austro-Prussian War',
		position: { lon: 14.5, lat: 50.5 },
		validFrom: '1866-06-14',
		validTo: '1866-08-23',
		wikidataId: 'Q154266',
		card: {
			title: 'Austro-Prussian War',
			summary:
				"Prussia's rapid victory in the Seven Weeks' War shattered Austrian leadership of Germany. Königgrätz on the Elbe decided the contest in a single afternoon, paving the way for a Prussian-dominated North German Confederation.",
			dateLabel: '14 Jun 1866 – 23 Aug 1866',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q154266',
			war: {
				theater: {
					bbox: [8, 48, 18, 54],
					label: 'Bohemia, Germany, and northern Italy'
				},
				belligerents: [
					{ side: 'prussia', name: 'Prussia & allies', color: '#5b8def' },
					{ side: 'austria', name: 'Austria & German Confederation', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'apw-bohemia',
						name: 'Bohemian campaign',
						start: '1866-06-14',
						end: '1866-07-03',
						summary:
							'Moltke\'s armies converged on Königgrätz and destroyed the Austrian main force in Bohemia.'
					},
					{
						id: 'apw-italy',
						name: 'Italian front',
						start: '1866-06-24',
						end: '1866-08-23',
						summary:
							'Austria repelled Italy at Custoza but could not recover after the decisive defeat in the north.'
					}
				],
				stepDays: 7
			}
		}
	},
	{
		id: 'war-franco-prussian',
		type: 'war',
		name: 'Franco-Prussian War',
		position: { lon: 5.0, lat: 49.0 },
		validFrom: '1870-07-19',
		validTo: '1871-05-28',
		wikidataId: 'Q46082',
		card: {
			title: 'Franco-Prussian War',
			summary:
				'Prussia\'s crushing defeat of France in 1870–71 completed German unification and toppled Napoleon III. Sedan, the siege of Metz, and the fall of Paris led to the proclamation of the German Empire at Versailles.',
			dateLabel: '19 Jul 1870 – 28 May 1871',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q46082',
			war: {
				theater: {
					bbox: [-1, 47, 10, 51],
					label: 'France and the Franco-German frontier'
				},
				belligerents: [
					{ side: 'germany', name: 'North German Confederation & allies', color: '#5b8def' },
					{ side: 'france', name: 'France', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'fpw-opening',
						name: 'Frontier battles',
						start: '1870-07-19',
						end: '1870-09-02',
						summary:
							'German armies encircled French forces at Sedan and captured Napoleon III along with an entire army.'
					},
					{
						id: 'fpw-sieges',
						name: 'Sieges and Paris',
						start: '1870-09-03',
						end: '1871-01-28',
						summary:
							'Metz surrendered after a long siege; Paris endured bombardment and famine before capitulation.'
					},
					{
						id: 'fpw-republic',
						name: 'Republican resistance',
						start: '1871-01-29',
						end: '1871-05-28',
						summary:
							'The new French Republic fought on in the provinces until Belfort and the Commune ended resistance.'
					}
				],
				stepDays: 7
			}
		}
	},
	{
		id: 'war-balkan',
		type: 'war',
		name: 'Balkan Wars',
		position: { lon: 23.0, lat: 42.0 },
		validFrom: '1912-10-08',
		validTo: '1913-08-10',
		wikidataId: 'Q151624',
		card: {
			title: 'Balkan Wars',
			summary:
				'Balkan League states seized most remaining Ottoman territory in Europe, then fought each other over the spoils. The wars redrew the map of the Balkans and deepened the rivalries that would help ignite World War I.',
			dateLabel: '8 Oct 1912 – 10 Aug 1913',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q151624',
			war: {
				theater: {
					bbox: [19, 39, 29, 44],
					label: 'Balkan peninsula'
				},
				belligerents: [
					{ side: 'balkan-league', name: 'Balkan League', color: '#5b8def' },
					{ side: 'ottomans', name: 'Ottoman Empire', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'bw-first',
						name: 'First Balkan War',
						start: '1912-10-08',
						end: '1913-05-30',
						summary:
							'Bulgaria, Greece, Serbia, and Montenegro drove Ottoman armies from Macedonia and Thrace.'
					},
					{
						id: 'bw-second',
						name: 'Second Balkan War',
						start: '1913-06-29',
						end: '1913-08-10',
						summary:
							'Bulgaria attacked its former allies; Romania and the Ottomans joined the counterattack, reshaping borders again.'
					}
				],
				stepDays: 7
			}
		}
	}
];
