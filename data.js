const roster=`1|Günther Schnaitt||0
20|Beatrice Reiter|160 64 L|4|3 2.40 67.9%
33|Maksym Tkach||1
63|Silvano Fichtenthal|170 88 L|4|1 2.40
80|Johannes Maurer-Stroh|182 88 L|3|1 1.62 90.9%
8|Christoph Schmidl|175 82 L|4 0 0|2 0 0
9|Chad Lindsly|190 87 L|4 1 0|3 2 1
11|Ryan Waddick|180 95 L|4 1 0|2 0 0
13|Dennis Schmelz|170 75 R|5 0 0|3 0 2
14|Christian Sumer (A)||0 0 0
19|Felix Zoufal (A)|181 72 L|4 1 1|4 1 2
55|Michael Krebs||4 0 0
65|Rudolf Böhme|185 79 R|2 0 0|3 1 0
81|Stefan Platzer|183 78 L||4 0 1
93|Noah Hermanek|179 80 R|5 1 2|5 0 1
2|Gernot Weller|183 99 R||5 3 1
5|Reinhold Six||3 2 1
7|Thomas Unterreiner|185 75 R||1 1 0
12|Manuel Janits|181 83 L||5 3 0
15|Herbert Windholz|183 95 L|2 0 0|0 0 0
17|Matthias Neubauer|170 66 L||3 6 5
21|Manuel Feichtinger|194 92 L|5 3 0|3 1 1
22|Stefan Lahodny|172 82 L|6 0 0|1 0 1
23|Julian Weinstabl|172 75 R||3 3 5
24|Florian Hell||6 0 1
25|Daniel Unterreiner|185 78 L|6 0 1|3 0 0
39|Daniel Ragger|187 83 L|4 0 0|4 0 0
41|Anton Makeev||3 0 0
42|Maximilian Knafl|179 70 L|5 1 3|3 0 1
44|Julian Maier|180 80 L|6 2 2|5 1 2
47|Peter Sedlak|182 74 L|5 1 0|5 1 0
48|Michael Reichard|185 85 L|1 0 0|3 0 1
58|Thomas Weiß|183 67 R||3 0 0
71|Alexander Schultes|189 90 L|5 1 1|4 0 2
75|Fedor Boriskov|180 79 R|5 0 3|5 5 4
77|Patrick Haas|170 89 R|4 0 3|1 0 1
97|Michael Weiß|190 90 L|2 0 0|2 0 1`.split('\n').map((line,i)=>{
 const [number,name,bio,vew,wll]=line.split('|')
 return {number,name,bio,stats:[vew,wll],position:i<5?1:i<15?2:3}
})
const standings=[
[['EC TÜV Marshals',5,4,0,1,'19:6',13,9],['EHV Vienna Eagles',6,4,1,1,'17:7',10,9],['EH FanatiK',6,4,1,1,'14:8',6,9],['EHC Vienna Wookies',8,2,6,0,'15:30',-15,4],['EHV Bärenbrüder I',5,1,4,0,'6:15',-9,2],['Wiener Sport-Club',4,0,3,1,'6:11',-5,1]],
[['EHV Vienna Eagles',5,4,1,'43:15',28,8],['EHC Vienna Wolves',5,3,0,'34:11',23,8],['EH FanatiK',5,3,1,'28:14',14,7],['Vienna University Totonka 2',5,3,2,'26:18',8,6],['EHC Vienna Wookies',4,2,1,'14:11',3,5],['EHC Vienna Vipers',4,2,2,'17:19',-2,4],['Austrian Angels',5,1,3,'20:26',-6,3],['EHV SunBLOCKERs',4,1,3,'14:26',-12,2],['PSV Wien-Vienna Icetigers',5,1,4,'9:35',-26,2],['Wiener Heizbären Hockey Club',4,0,3,'8:38',-30,1]]]
const venues=['','Steffl Arena · Halle 2','Eisring Süd','neuro.io arena · Haupthalle','neuro.io arena · Halle 2','neuro.io arena · Halle 3','Wiener Eislaufverein']
const leagues=['VEW Division A','WLL3']
const teamApp='https://ehfanatik.teamapp.com/'
const wehv='https://www.wehv.at/de/jakumi-leagues/wiener-landesliga-3/'
const vew='https://eishockey-vew.at/publicavailable/stats/'
const games=[
['01-09','19:20',0,1,1,'Wiener Sport-Club',169],
['01-11','19:35',1,2,0,'Austrian Angels','32265988-jakumi-3-vs-angels'],
['01-23','21:15',1,3,1,'EHC Vienna Wookies','32265992-jakumi-3-vs-wookies'],
['01-28','',1,4,0,'EHV Vienna Eagles','32265999-jakumi-3-vs-eagles'],
['02-06','',0,0,0,'EHV Vienna Eagles',185],
['02-10','21:15',1,2,0,'PSV Wien-Vienna Icetigers','32266002-jakumi-3-vs-icetigers'],
['02-13','',0,0,0,'EHV Bärenbrüder I',189],
['02-27','',0,0,0,'EC TÜV Marshals',198],
['12-19','1:5',0,1,0,'EHC Vienna Wookies',165,'0:0, 1:2, 0:3'],
['12-15','4:4',1,2,0,'EHC Vienna Wolves','a19e8124-b674-49b0-b554-9b67fababae3','0:0, 1:3, 3:1'],
['12-05','1:0',0,6,1,'EHV Bärenbrüder I',157,'0:0, 1:0, 0:0'],
['11-26','3:5',1,2,0,'Vienna University Totonka 2','3927c39a-8b2b-4006-be44-73b09fcc3da5','1:2, 1:1, 1:2'],
['11-21','2:1',0,1,1,'EHC Vienna Wookies',152,'1:0, 0:0, 1:1'],
['11-20','7:5',1,5,1,'EHC Vienna Vipers','e0dbda95-e9f5-464a-99c3-7731f11b249b','0:2, 2:2, 5:1'],
['11-14','0:2',0,1,1,'EHV Vienna Eagles',145,'0:2, 0:0, 0:0'],
['11-11','1:2',1,3,1,'EHV SunBLOCKERs','e957c130-2aae-4a5d-9cc8-526b8692a4a2','1:2, 0:0, 0:0'],
['11-06','11:0',1,3,1,'Wiener Heizbären','1f498817-4ef3-4604-9d91-fee1cef9a59a','1:0, 4:0, 6:0'],
['10-31','3:3',0,1,1,'EC TÜV Marshals',137,'2:0, 0:2, 1:1'],
['10-24','1:3',0,5,0,'Wiener Sport-Club',128,'0:2, 0:1, 1:0']
].map(([day,time,league,venue,home,other,id,periods],index)=>({
 date:(periods?'2026-':'2027-')+day,time,league,venue,periods,index,
 teams:home?['EH FanatiK',other]:[other,'EH FanatiK'],
 url:!league?vew+'games/'+id+'?season=5':periods?wehv+'game/?id='+id:teamApp+'events/'+id+'?_detail=v1'
}))
const films={hero:'',team:'',club:''}

