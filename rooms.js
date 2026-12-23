// Where everything stands in each home's room (docs/homes.md). Plain numbers on a 1672 × 941 picture: home-scene.js
// draws them and the tests check them. Labels and what's present come from apartment.js.
//   spots: id → [x, y, width, height, standX, standY, facing], the object in the art and where you stand to use it
//   floor: where feet can go. top is higher in the rooms with more floor
//   desk, phone, calendar, plaque, notebook, records: where the game puts its own things. [x, y] is the middle of the
//     bottom edge for things that stand on something, and the middle for things on the wall
//   front: a piece of the room that stands before the computer, with its top left corner
//   door: a real door to come in by. The first apartment has a way out off the right edge instead
export const W=1672,H=941;
export const FLOOR={left:100,right:1600,top:700,bottom:915};
const props='assets/homes/props/';
export const ROOMS={
  apartment:{art:'assets/backgrounds/bedroom.webp',floor:FLOOR,desk:[1133,494,1],phone:[428,502],calendar:[1380,230,84],plaque:[1520,253,118],
    spots:{bed:[40,430,325,225,430,720,'left'],phone:[368,470,104,140,420,712,'up'],wardrobe:[485,330,215,300,595,715,'up'],magazines:[748,500,135,128,815,712,'up'],notebook:[960,440,110,85,1015,715,'up'],
      laptop:[1072,395,123,100,1135,715,'up'],radio:[1197,400,54,80,1225,712,'up'],calendar:[1338,182,84,96,1395,722,'up'],mic:[1362,318,140,372,1330,735,'right'],plaques:[1480,192,80,122,1505,730,'up'],exit:[1590,640,82,290,1590,800,'right']}},
  loft:{art:'assets/homes/loft-room.webp',floor:{...FLOOR,top:675},desk:[1160,496,.84],phone:[831,574],calendar:[1098,300,84],plaque:[1196,300,112],notebook:[648,561,72],door:[1596,672],
    spots:{bed:[62,452,282,180,300,690,'left'],phone:[775,528,112,88,831,690,'up'],wardrobe:[358,328,205,275,460,690,'up'],magazines:[1352,412,124,124,1415,690,'up'],notebook:[606,524,86,50,640,690,'up'],
      laptop:[1110,390,108,108,1160,690,'up'],radio:[1050,424,58,72,1078,690,'up'],calendar:[1056,258,84,84,1098,700,'up'],mic:[1220,396,90,236,1330,705,'left'],plaques:[1140,240,112,120,1230,700,'up'],exit:[1528,316,136,284,1596,690,'up']}},
  townhouse:{art:'assets/homes/townhouse-room.webp',floor:{...FLOOR,top:655},desk:[1102,471,.92],phone:[72,516],calendar:[960,240,84],plaque:[1072,245,120],notebook:[722,514,72],door:[1599,650],front:[`${props}chair-townhouse.webp`,1071,447],
    spots:{bed:[108,480,278,132,330,680,'left'],phone:[5,455,100,160,110,690,'left'],wardrobe:[338,156,192,322,434,670,'up'],magazines:[1338,352,142,110,1410,670,'up'],notebook:[678,470,92,52,722,670,'up'],
      laptop:[1040,366,124,106,1102,680,'up'],radio:[1186,408,58,62,1215,670,'up'],calendar:[918,198,84,84,960,680,'up'],mic:[886,364,94,236,880,690,'up'],plaques:[1016,184,112,122,1060,690,'up'],exit:[1535,250,130,326,1599,670,'up']}},
  hills:{art:'assets/homes/hills-room.webp',floor:{...FLOOR,top:620},desk:[1351,424,.95],phone:[748,476],calendar:[1292,214,84],plaque:[1396,218,116],notebook:[308,492,72],door:[1606,600],front:[`${props}chair-hills.webp`,1313,381],
    spots:{bed:[172,355,285,130,470,650,'left'],phone:[728,430,40,66,730,640,'up'],wardrobe:[18,170,142,328,110,640,'up'],magazines:[772,412,124,116,850,640,'up'],notebook:[262,462,92,74,308,640,'up'],
      laptop:[1288,318,126,108,1351,640,'up'],radio:[1443,340,60,78,1473,640,'up'],calendar:[1250,172,84,84,1270,650,'up'],mic:[1112,308,80,216,1130,640,'up'],plaques:[1340,160,112,118,1410,650,'up'],exit:[1552,216,108,288,1590,640,'up']}},
  penthouse:{art:'assets/homes/penthouse-room.webp',floor:{...FLOOR,top:640},desk:[1174,456,.9],phone:[965,502],calendar:[1162,236,84],plaque:[1398,292,84],notebook:[724,524,72],records:[1398,392],door:[1585,632],front:[`${props}chair-penthouse.webp`,1168,440],
    spots:{bed:[55,474,360,102,450,665,'left'],phone:[940,452,50,102,965,660,'up'],wardrobe:[262,240,170,232,350,655,'up'],magazines:[1325,344,146,52,1420,660,'up'],notebook:[678,494,92,66,724,660,'up'],
      laptop:[1114,356,120,102,1174,660,'up'],radio:[1236,366,52,82,1262,660,'up'],calendar:[1120,194,84,84,1130,670,'up'],mic:[988,355,72,190,1035,660,'up'],plaques:[1325,246,146,90,1398,670,'up'],exit:[1536,258,98,312,1580,660,'up']}},
  estate:{art:'assets/homes/estate-room.webp',floor:{...FLOOR,top:655},desk:[1041,477,.58],phone:[742,531],calendar:[1395,434,92],plaque:[1395,287,116],notebook:[636,532,64],door:[1588,648],front:[`${props}chair-estate.webp`,1065,466],
    spots:{bed:[70,496,312,86,420,680,'left'],phone:[716,484,54,88,745,670,'up'],wardrobe:[283,280,152,214,360,670,'up'],magazines:[1250,400,76,60,1280,670,'up'],notebook:[596,506,80,66,636,670,'up'],
      laptop:[1002,408,76,72,1041,670,'up'],radio:[1180,394,50,64,1206,670,'up'],calendar:[1349,388,92,92,1370,680,'up'],mic:[1080,396,82,82,1120,670,'up'],plaques:[1338,226,116,124,1420,690,'up'],exit:[1520,250,132,328,1588,672,'up']}}
};
export const room=id=>ROOMS[id]??ROOMS.apartment;
export const SPOTS=Object.keys(ROOMS.apartment.spots);
