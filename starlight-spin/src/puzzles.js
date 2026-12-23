/* Starlight Spin: puzzle bank.
   One puzzle per line:  LEVEL PHRASE | clue
   Level 1 = Little Kids (each has a clue Stella can read out), 2 = Family, 3 = Expert.
   Phrases may use A-Z, spaces, hyphens and apostrophes. The board is 12 letters wide and 4 rows tall. */
(function () {
  'use strict';
  const CATS = {}, LIST = [], FINALE = [];
  const parse = (cat, body, out) => body.trim().split('\n').forEach(line => {
    const m = /^\s*([123])\s+([^|]+?)\s*(?:\|\s*(.+))?$/.exec(line);
    if (m) out.push({ cat, level: +m[1], text: m[2], clue: m[3] || '' });
  });
  const C = (id, name, photo, body) => { CATS[id] = { name, photo }; parse(id, body, LIST); };

  C('animals', 'Animals', 'elephants', `
    1 BABY ELEPHANT | It is little and gray, and it has a trunk
    1 FLUFFY BUNNY | It is soft, it has long ears, and it hops
    1 PUPPY DOG | It wags its tail when you come home
    1 KITTY CAT | It purrs and chases string
    1 HUNGRY SHARK | A big fish with lots of teeth
    1 TALL GIRAFFE | It eats leaves from the tops of trees
    1 SLEEPY BEAR | It naps all winter long
    1 PINK FLAMINGO | This bird likes to stand on one leg
    1 DANCING PENGUIN | A black and white bird that feels the beat
    1 BUSY BEE | It buzzes and makes honey
    2 SCHOOL OF FISH
    2 BALD EAGLE
    2 ALLIGATOR IN THE SWAMP
    2 A PACK OF WOLVES
    2 MOTHER HEN AND HER CHICKS
    2 KANGAROO WITH A FULL POUCH
    2 GOLDEN RETRIEVER PUPPIES
    2 CHEETAH CHASING ITS LUNCH
    2 HEDGEHOG CURLED IN A BALL
    2 HUMPBACK WHALE
    3 DUCK-BILLED PLATYPUS
    3 HIBERNATING GRIZZLY BEARS
    3 A MIGRATING FLOCK OF GEESE
    3 CAMOUFLAGED CHAMELEON
    3 POISON DART FROG
    3 MIGRATING MONARCH BUTTERFLIES
    3 NOCTURNAL BARN OWL`);

  C('food', 'Food and Treats', 'cake', `
    1 ICE CREAM CONE | A cold treat you lick before it drips
    1 HOT DOG | It goes in a long bun
    1 CHEESE PIZZA | It is round and hot, and you cut it into slices
    1 BIRTHDAY CAKE | It has candles on top
    1 APPLE PIE | A round baked treat with fruit inside
    1 FRUIT SALAD | Grapes, melon and berries all in one bowl
    1 GRILLED CHEESE | A warm, melty sandwich
    1 MAC AND CHEESE | Little noodles in a yellow sauce
    1 BANANA SPLIT | Ice cream with a long yellow fruit
    1 COOKIES AND MILK | A snack you can dunk
    1 PANCAKES | They are flat and round, with syrup on top
    2 SPAGHETTI AND MEATBALLS
    2 PEANUT BUTTER AND JELLY
    2 CHOCOLATE CHIP COOKIES
    2 BUTTERED POPCORN
    2 BISCUITS AND GRAVY
    2 FRESH SQUEEZED LEMONADE
    2 BLUEBERRY WAFFLES
    2 CHICKEN NOODLE SOUP
    2 CORN ON THE COB
    2 HOT FUDGE SUNDAE
    2 SCRAMBLED EGGS AND TOAST
    2 CHIPS AND SALSA
    2 CHOCOLATE COVERED STRAWBERRIES
    3 WARM CINNAMON ROLLS WITH ICING
    3 STRAWBERRY RHUBARB PIE
    3 TOASTED SESAME BAGEL WITH CREAM CHEESE
    3 CARAMELIZED ONIONS
    3 QUICHE AND A SIDE SALAD
    3 ZESTY GUACAMOLE
    3 BUTTERNUT SQUASH RAVIOLI`);

  C('house', 'Around the House', 'parlor', `
    1 TEDDY BEAR | You hug it at bedtime
    1 BUNK BED | One person sleeps on top and one on the bottom
    1 BUBBLE BATH | It gets you clean with lots of suds
    1 FRONT DOOR | Knock on it when you visit
    1 PILLOW FORT | Build it with cushions and blankets
    1 TOY BOX | You put your playthings away in it
    1 FUZZY SLIPPERS | They keep your feet warm
    1 COOKIE JAR | Don't get caught with your hand in it
    1 ALARM CLOCK | It wakes you up
    1 GARDEN HOSE | You water the flowers with it
    2 REMOTE CONTROL
    2 LAUNDRY BASKET
    2 ROCKING CHAIR ON THE PORCH
    2 JUNK DRAWER
    2 BACKYARD SWING SET
    2 SALT AND PEPPER SHAKERS
    2 WASHER AND DRYER
    2 MAGNETS ON THE FRIDGE
    2 WELCOME MAT
    2 A SINK FULL OF DIRTY DISHES
    3 GRANDFATHER CLOCK
    3 STAINLESS STEEL APPLIANCES
    3 CHANDELIER IN THE FOYER
    3 AN EXTRA SET OF HOUSE KEYS
    3 WALK-IN CLOSET
    3 HANDMADE PATCHWORK QUILT
    3 SQUEAKY FLOORBOARDS`);

  C('school', 'At School', 'chalkboard', `
    1 SCHOOL BUS | It is big and yellow, and it picks you up
    1 LUNCH BOX | It holds your sandwich
    1 ART CLASS | Paint, glue and glitter
    1 SHOW AND TELL | You bring something special to talk about
    1 GLUE STICK | It makes paper stay put
    1 MY BEST FRIEND | The person you always sit with
    1 BOX OF CRAYONS | You color with these
    1 STORY TIME | You sit on the rug and listen
    1 JUMP ROPE | You skip over it at recess
    1 GOLD STAR | You get one for a great job
    2 FIELD TRIP TO THE MUSEUM
    2 SCIENCE FAIR PROJECT
    2 PENCIL SHARPENER
    2 THE DOG ATE MY HOMEWORK
    2 SPELLING BEE CHAMPION
    2 RECESS ON THE PLAYGROUND
    2 PERFECT ATTENDANCE
    2 SUBSTITUTE TEACHER
    2 THREE-RING BINDER
    2 LIBRARY CARD
    2 BACK TO SCHOOL SHOPPING
    3 EXTRA CREDIT QUESTION
    3 STANDING OVATION AT THE SCHOOL PLAY
    3 PAPIER-MACHE VOLCANO
    3 CLASS PRESIDENT
    3 CHEMISTRY EXPERIMENT
    3 ROUGH DRAFT
    3 HIGH SCHOOL GUIDANCE COUNSELOR`);

  C('vacation', 'On Vacation', 'beach', `
    1 SANDY BEACH | Bring a bucket and a shovel
    1 SAND CASTLE | Build it before the tide comes in
    1 SWIMMING POOL | Do a cannonball into it
    1 ROAD TRIP | A long drive with lots of snacks
    1 CAMPFIRE | You toast marshmallows over it
    1 PALM TREE | Coconuts grow on it
    1 FLIP FLOPS | Shoes that go slap, slap, slap
    1 BEACH BALL | Blow it up and bop it in the air
    1 WATER SLIDE | Climb up, then splash down
    2 SUITCASE FULL OF SOUVENIRS
    2 SNORKELING IN CLEAR BLUE WATER
    2 SLEEPING UNDER THE STARS
    2 WINDOW SEAT PLEASE
    2 BOARDING PASS
    2 POSTCARD FROM PARADISE
    2 SUNSCREEN AND SUNGLASSES
    2 HOT AIR BALLOON RIDE
    2 CABIN BY THE LAKE
    2 ARE WE THERE YET
    3 OCEANFRONT HOTEL SUITE
    3 SCENIC MOUNTAIN OVERLOOK
    3 CARRY-ON LUGGAGE ONLY
    3 WHITEWATER RAFTING ADVENTURE
    3 JET LAG
    3 DO NOT DISTURB SIGN
    3 TROPICAL ISLAND GETAWAY`);

  C('fair', 'Fun at the Fair', 'carousel', `
    1 FERRIS WHEEL | A giant circle that lifts you up high
    1 COTTON CANDY | It is pink, fluffy and very sweet
    1 BUMPER CARS | You crash them for fun
    1 CAROUSEL HORSE | It goes up and down and round and round
    1 BIG BALLOON | Hold the string tight or it floats away
    1 FACE PAINT | It can turn you into a tiger
    1 FUNNY CLOWN | Someone with a red nose and big shoes
    1 GIANT SLIDE | You zoom down it on a mat
    1 PETTING ZOO | You can feed the goats there
    2 ROLLER COASTER
    2 HALL OF MIRRORS
    2 RING TOSS
    2 STEP RIGHT UP
    2 CARAMEL APPLE ON A STICK
    2 FUNNEL CAKE WITH POWDERED SUGAR
    2 FIREWORKS FINALE
    2 THE BIGGEST PUMPKIN AT THE FAIR
    2 HOLD ON TIGHT
    3 DARING TRAPEZE ARTIST
    3 FREE ADMISSION BEFORE NOON
    3 LOG FLUME RIDE
    3 OVERSIZED STUFFED ANIMALS
    3 JUGGLING UNICYCLIST
    3 MIDWAY GAMES AND RIDES`);

  C('space', 'Outer Space', 'astronaut', `
    1 ROCKET SHIP | Three, two, one, blast off
    1 FULL MOON | It is big, round and bright at night
    1 SHOOTING STAR | Make a wish when you see one
    1 PLANET EARTH | We all live here
    1 RED PLANET | Another name for Mars
    1 SPACE SUIT | An astronaut wears it
    1 ALIEN FRIEND | A pal from another world
    1 MOON ROCK | A stone from high up in the night sky
    2 THE RINGS OF SATURN
    2 MISSION CONTROL
    2 THE MILKY WAY GALAXY
    2 ASTRONAUT FLOATING IN SPACE
    2 FIRST FOOTPRINTS ON THE MOON
    2 COUNTDOWN TO LIFTOFF
    2 TOTAL SOLAR ECLIPSE
    2 A TELESCOPE POINTED AT JUPITER
    2 ZERO GRAVITY
    3 ORBITING SPACE STATION
    3 A HUNDRED BILLION GALAXIES
    3 SUPERNOVA EXPLOSION
    3 THE PHASES OF THE MOON
    3 ASTEROID BELT
    3 INTERSTELLAR TRAVEL
    3 ROBOTIC ROVER ON MARS
    3 LIGHT YEARS AWAY`);

  C('nature', 'The Great Outdoors', 'waterfall', `
    1 RAINBOW | You see it when the sun comes out after a storm
    1 BIG GREEN TREE | Birds build nests in it
    1 BUTTERFLY | It used to be a caterpillar
    1 MUD PUDDLE | Splash in it with your boots on
    1 SNOWMAN | He has a carrot nose
    1 SUNFLOWER | It is tall and yellow, and you can eat its seeds
    1 ANTHILL | Lots of tiny bugs live in it
    1 PINE CONE | You find it on the ground in the woods
    1 WATERFALL | A river tumbling off a cliff
    1 BIRD'S NEST | Eggs are safe inside
    2 BABBLING BROOK
    2 FOUR-LEAF CLOVER
    2 COLORFUL FALL LEAVES
    2 WINDING HIKING TRAIL
    2 THUNDER AND LIGHTNING
    2 FRESHLY FALLEN SNOW
    2 ROLLING HILLS AND VALLEYS
    2 FROG ON A LILY PAD
    2 SPARKLING MOUNTAIN LAKE
    2 WATCHING THE SUN GO DOWN
    3 ERUPTING VOLCANO
    3 PETRIFIED FOREST
    3 GIANT REDWOOD TREES
    3 STALACTITES AND STALAGMITES
    3 THE NORTHERN LIGHTS
    3 OLD FAITHFUL GEYSER
    3 TORRENTIAL DOWNPOUR
    3 ROCKY SHORELINE AT LOW TIDE`);

  C('sports', 'Sports and Games', 'stadium', `
    1 HOME RUN | You hit the baseball out of the park
    1 SOCCER BALL | You kick it, no hands allowed
    1 HIDE AND SEEK | Count to ten, then go look
    1 BOARD GAME | Roll the dice and move your piece
    1 TREASURE HUNT | Follow the map to find the prize
    1 TUG OF WAR | Two teams pull on one rope
    1 SNOWBALL FIGHT | Winter fun, but you have to duck
    1 FREEZE TAG | When you are caught, you can't move
    1 HIGH FIVE | You slap hands with a teammate
    1 GO TEAM GO | You cheer it from the stands
    2 SLAM DUNK
    2 HOLE IN ONE
    2 SEVENTH INNING STRETCH
    2 EXTRA INNINGS
    2 GOLD MEDAL CEREMONY
    2 ROCK PAPER SCISSORS
    2 THE CROWD GOES WILD
    2 TOUCHDOWN DANCE
    2 GOALIE MAKES THE SAVE
    2 CHECKMATE IN THREE MOVES
    2 PERSONAL BEST
    3 SYNCHRONIZED SWIMMING
    3 BASES LOADED WITH TWO OUTS
    3 PHOTO FINISH
    3 UNDEFEATED HEAVYWEIGHT CHAMPION
    3 DOUBLE OVERTIME THRILLER
    3 JIGSAW PUZZLE WITH A MISSING PIECE
    3 QUARTERBACK SNEAK
    3 EXHIBITION MATCH`);

  C('stories', 'Story Time', 'books', `
    1 THREE LITTLE PIGS | A wolf huffed and puffed at their houses
    1 FAIRY TALE | It starts with once upon a time
    1 MAGIC BEANS | Jack planted them and up they grew
    1 GINGERBREAD MAN | A cookie who could really run
    1 GLASS SLIPPER | She lost it on the stairs at midnight
    1 PIRATE SHIP | It flies a flag with a skull on it
    1 FRIENDLY DRAGON | It breathes fire, but it is nice
    1 MAGIC WAND | Wave it and see what happens
    1 THE UGLY DUCKLING | He grew up to be a swan
    1 KING AND QUEEN | They wear crowns and live in a castle
    2 ONCE UPON A TIME
    2 HAPPILY EVER AFTER
    2 LITTLE RED RIDING HOOD
    2 GOLDILOCKS AND THE THREE BEARS
    2 THE TORTOISE AND THE HARE
    2 JACK AND THE BEANSTALK
    2 TREASURE MAP WITH AN X
    2 THE PRINCESS AND THE PEA
    2 KNIGHT IN SHINING ARMOR
    2 THE LAST CHAPTER
    2 PIRATES LOOKING FOR GOLD
    3 ROBIN HOOD AND HIS MERRY MEN
    3 SHERLOCK HOLMES AND DOCTOR WATSON
    3 THE ADVENTURES OF TOM SAWYER
    3 AROUND THE WORLD IN EIGHTY DAYS
    3 ALICE IN WONDERLAND
    3 THE PIED PIPER OF HAMELIN
    3 A SURPRISE TWIST ENDING`);

  C('sayings', 'What People Say', 'megaphone', `
    1 GOOD MORNING | You say it when you wake up
    1 HAPPY BIRTHDAY | You say it to someone who is one year older
    1 THANK YOU | Two very polite words
    1 SWEET DREAMS | You say it at bedtime
    1 SEE YOU LATER | Another way to say goodbye
    1 LET'S PLAY | You say it when it is time to have fun
    1 OH MY GOODNESS | You say it when you are surprised
    1 YUMMY IN MY TUMMY | You say it when a snack is so good
    1 READY SET GO | You say it to start a race
    1 I LOVE YOU | Three words that go with a hug
    2 PIECE OF CAKE
    2 AS EASY AS PIE
    2 IT'S RAINING CATS AND DOGS
    2 BREAK A LEG
    2 PRACTICE MAKES PERFECT
    2 BETTER LATE THAN NEVER
    2 THE EARLY BIRD GETS THE WORM
    2 COOL AS A CUCUMBER
    2 MONKEY SEE MONKEY DO
    2 TWO PEAS IN A POD
    2 CAT GOT YOUR TONGUE
    2 HOLD YOUR HORSES
    2 FINDERS KEEPERS
    2 LAUGHTER IS THE BEST MEDICINE
    2 TIME FLIES WHEN YOU'RE HAVING FUN
    3 DON'T PUT ALL YOUR EGGS IN ONE BASKET
    3 A PENNY SAVED IS A PENNY EARNED
    3 WHEN PIGS FLY
    3 ACTIONS SPEAK LOUDER THAN WORDS
    3 THE BEST THING SINCE SLICED BREAD
    3 BARKING UP THE WRONG TREE
    3 WHERE THERE'S SMOKE THERE'S FIRE
    3 A PICTURE IS WORTH A THOUSAND WORDS
    3 BITE OFF MORE THAN YOU CAN CHEW`);

  C('doing', 'What Are You Doing?', 'coaster', `
    1 RIDING A BIKE | Two wheels, and don't forget a helmet
    1 FLYING A KITE | You need wind and string
    1 TAKING A NAP | Eyes closed in the middle of the day
    1 BLOWING BUBBLES | They are soapy and round, and they pop
    1 BRUSHING MY TEETH | You do it up and down, twice a day
    1 WALKING THE DOG | Don't forget the leash
    1 BAKING COOKIES | The kitchen smells so good
    1 TELLING JOKES | You do it to make people laugh
    1 JUMPING FOR JOY | So happy that both feet leave the ground
    1 EATING LUNCH | You do it at noon
    2 DANCING IN THE KITCHEN
    2 ROASTING MARSHMALLOWS
    2 LOOKING FOR LOST SOCKS
    2 SINGING IN THE SHOWER
    2 BUILDING A TREE HOUSE
    2 FEEDING THE DUCKS AT THE PARK
    2 MAKING FUNNY FACES
    2 PLANTING A VEGETABLE GARDEN
    2 JUMPING ON A TRAMPOLINE
    2 HITTING THE SNOOZE BUTTON
    2 WAITING FOR THE TOOTH FAIRY
    2 LEARNING A MAGIC TRICK
    3 HUMMING A CATCHY TUNE
    3 PARALLEL PARKING
    3 SURPRISING MOM WITH BREAKFAST IN BED
    3 FOLDING A FITTED SHEET
    3 UNTANGLING HOLIDAY LIGHTS
    3 TAKING THE SCENIC ROUTE
    3 REARRANGING THE FURNITURE`);

  C('rhymes', 'It Rhymes', 'boombox', `
    1 FUNNY BUNNY | A rabbit who tells jokes
    1 BIG PIG | A giant animal that says oink
    1 BEAR CHAIR | A place for a grizzly to sit
    1 PINK DRINK | Strawberry milk is one
    1 SNACK ATTACK | When you need crackers right now
    1 WET PET | A dog after a bath
    1 FROG ON A LOG | A green hopper takes a seat
    1 SHEEP ASLEEP | A woolly animal is taking a nap
    1 COOL POOL | Where to swim on a hot day
    1 BRIGHT LIGHT | Put your sunglasses on
    2 SUPER DUPER
    2 HOCUS POCUS
    2 FENDER BENDER
    2 FUDDY-DUDDY
    2 HUMPTY DUMPTY
    2 NITTY-GRITTY
    2 DREAM TEAM
    2 MAKE OR BREAK
    2 SURF AND TURF
    2 MEAL DEAL
    2 DOUBLE TROUBLE
    2 LEAN GREEN BEAN
    2 NO PAIN NO GAIN
    2 TAP YOUR FEET TO THE BEAT
    3 BIRDS OF A FEATHER FLOCK TOGETHER
    3 AN APPLE A DAY KEEPS THE DOCTOR AWAY
    3 SHOP TILL YOU DROP
    3 MY WAY OR THE HIGHWAY
    3 USE IT OR LOSE IT
    3 WHEN THE CAT'S AWAY THE MICE WILL PLAY
    3 A FRIEND IN NEED IS A FRIEND INDEED`);

  C('jobs', 'Jobs People Do', 'lighthouse', `
    1 FIREFIGHTER | This person rides in a big red truck
    1 MAIL CARRIER | This person brings you letters
    1 ART TEACHER | This person shows you how to paint
    1 ASTRONAUT | This person goes to work in a rocket
    1 BALLET DANCER | This person spins on tippy toes
    1 PIZZA CHEF | This person tosses dough in the air
    1 ZOOKEEPER | This person feeds the lions
    1 BUS DRIVER | This person takes you to school
    1 SOCCER COACH | This person blows a whistle on the field
    1 DAIRY FARMER | This person gets up early to milk the cows
    2 ICE CREAM TRUCK DRIVER
    2 CROSSING GUARD
    2 MARINE BIOLOGIST
    2 VETERINARIAN
    2 LIGHTHOUSE KEEPER
    2 AIRLINE PILOT
    2 SCHOOL PRINCIPAL
    2 LION TAMER
    2 MOVIE STAR
    2 WEDDING PHOTOGRAPHER
    2 STAND-UP COMEDIAN
    3 BRAIN SURGEON
    3 ORCHESTRA CONDUCTOR
    3 STUNT DOUBLE
    3 FORENSIC ACCOUNTANT
    3 SCUBA INSTRUCTOR
    3 FOSSIL HUNTER
    3 PROFESSIONAL ICE SKATER`);

  C('holidays', 'Holidays and Parties', 'holiday', `
    1 CANDY CANE | It has red and white stripes and a hook
    1 SPOOKY PUMPKIN | It glows on the porch in October
    1 EASTER EGG | You paint it, then hide it
    1 PARTY HAT | It is pointy and goes on your head
    1 TRICK OR TREAT | You say it at every door in a costume
    1 GIFT WRAP | Paper that goes around a present
    1 SECRET VALENTINE | A mystery card with a heart on it
    1 BIRTHDAY PARTY | Games, cake and presents
    1 TURKEY DINNER | A big meal in November
    1 COSTUME PARTY | Everyone comes dressed up as something else
    2 PIN THE TAIL ON THE DONKEY
    2 THANKSGIVING DINNER
    2 NEW YEAR'S RESOLUTION
    2 HAUNTED HOUSE
    2 UGLY SWEATER CONTEST
    2 GINGERBREAD HOUSE
    2 MAKE A WISH AND BLOW OUT THE CANDLES
    2 SURPRISE PARTY
    2 FOURTH OF JULY PARADE
    2 LIGHTING THE MENORAH
    3 SECRET SANTA GIFT EXCHANGE
    3 MISTLETOE OVER THE DOORWAY
    3 CONFETTI AT MIDNIGHT
    3 GROUNDHOG DAY FORECAST
    3 MASQUERADE BALL
    3 LEFTOVER PUMPKIN PIE`);

  C('go', 'On the Go', 'redcar', `
    1 FIRE TRUCK | It is big, red and loud
    1 CHOO-CHOO TRAIN | It goes clickety-clack down the track
    1 RACE CAR | It zooms to the finish line
    1 SAILBOAT | The wind pushes it across the water
    1 ICE CREAM TRUCK | You hear its bells coming down the street
    1 MONSTER TRUCK | It has giant wheels and crushes things
    1 HOT AIR BALLOON | You float up in its basket
    1 YELLOW TAXI | A cab in the city
    1 TRICYCLE | A bike with three wheels
    1 SPEEDBOAT | It zips across the lake
    2 BULLET TRAIN
    2 CONVERTIBLE WITH THE TOP DOWN
    2 FLAT TIRE
    2 RUSH HOUR TRAFFIC
    2 BICYCLE BUILT FOR TWO
    2 FASTEN YOUR SEAT BELT
    2 FULL TANK OF GAS
    2 PIT STOP
    2 PARKING GARAGE
    3 AUTONOMOUS VEHICLE
    3 MOTORCYCLE WITH A SIDECAR
    3 SUBMARINE PERISCOPE
    3 BUMPER TO BUMPER TRAFFIC
    3 FREQUENT FLYER MILES
    3 HORSE-DRAWN CARRIAGE`);

  C('music', 'Music and Dance', 'ukulele', `
    1 DRUM SET | Boom, crash, tap
    1 MARCHING BAND | They play music and walk in step
    1 TAP SHOES | They click when you dance
    1 LOUD TRUMPET | A shiny brass horn that goes toot
    1 PIANO KEYS | Some are black and some are white
    1 DANCE PARTY | Turn up the music and wiggle
    1 AIR GUITAR | You rock out, but there is nothing in your hands
    1 BANJO PLAYER | Someone who strums and picks on the porch
    2 ELECTRIC GUITAR SOLO
    2 BATTLE OF THE BANDS
    2 KARAOKE NIGHT
    2 BARBERSHOP QUARTET
    2 DISCO BALL
    2 SQUARE DANCING
    2 JAZZ SAXOPHONE
    2 GRAND PIANO
    2 HIP-HOP DANCE CLASS
    2 FRONT ROW CONCERT TICKETS
    3 SYMPHONY ORCHESTRA
    3 PERCUSSION SECTION
    3 CLASSICAL VIOLIN CONCERTO
    3 A STANDING ROOM ONLY CROWD
    3 FLAMENCO DANCERS
    3 OPENING ACT
    3 XYLOPHONE MALLETS`);

  C('places', 'Places to See', 'canyon', `
    1 THE ZOO | Lions, monkeys and bears live there
    1 NORTH POLE | The very top of the world
    1 TOY STORE | A shop you never want to leave
    1 WATER PARK | It has slides and splashing everywhere
    1 TREE HOUSE | A clubhouse up in the branches
    1 CANDY SHOP | It has jars full of sweet things
    1 HAUNTED CASTLE | A spooky place with towers
    1 DESERT ISLAND | Sand, one palm tree and nobody else
    1 THE LIBRARY | You go there to borrow books
    2 THE GRAND CANYON
    2 THE EIFFEL TOWER
    2 NIAGARA FALLS
    2 THE STATUE OF LIBERTY
    2 NEW YORK CITY
    2 THE GOLDEN GATE BRIDGE
    2 MOUNT RUSHMORE
    2 THE GREAT WALL OF CHINA
    2 THE WHITE HOUSE
    2 SUNNY CALIFORNIA
    2 THE AMAZON RAINFOREST
    2 THE PYRAMIDS OF EGYPT
    3 YELLOWSTONE NATIONAL PARK
    3 THE GREAT BARRIER REEF
    3 THE LEANING TOWER OF PISA
    3 BUCKINGHAM PALACE
    3 SYDNEY OPERA HOUSE
    3 MOUNT KILIMANJARO
    3 THE SCOTTISH HIGHLANDS
    3 THE FRENCH RIVIERA
    3 ALBUQUERQUE NEW MEXICO`);

  CATS.family = { name: 'From Your Family', photo: 'holiday' };

  /* Short phrases for the grand finale. */
  const F = (cat, body) => parse(cat, body, FINALE);
  F('house', `
    1 RUBBER DUCK | It floats in the tub
    1 WARM BLANKET | You snuggle under it
    1 FISH BOWL | A goldfish swims in it
    1 PIGGY BANK | You drop coins in it
    2 BUBBLE WRAP
    2 FAMILY PHOTO
    2 COMFY COUCH
    3 COZY WINDOW NOOK
    3 DOUBLE BOILER`);
  F('food', `
    1 CHOCOLATE MILK | It is cold, brown and sweet
    1 ORANGE JUICE | You drink it at breakfast
    1 LEMON PIE | It is yellow, sweet and sour
    2 KEY LIME PIE
    2 HOMEMADE FUDGE
    2 MIDNIGHT SNACK
    3 WHOLE WHEAT MUFFIN
    3 FIZZY DRINK`);
  F('animals', `
    1 HAPPY PUPPY | A little pet with a wagging tail
    1 WIGGLY WORM | It lives in the dirt and birds eat it
    1 QUACKING DUCK | It paddles on the pond and makes noise
    2 HUNGRY HIPPO
    2 FLYING FISH
    2 GOOFY MONKEY
    3 WOOLLY MAMMOTH
    3 BUZZING BEEHIVE
    3 GLOWING FIREFLY`);
  F('fair', `
    1 MAGIC SHOW | A rabbit comes out of a hat
    1 PUPPET SHOW | The actors have hands inside them
    2 PHOTO BOOTH
    2 WINNING TICKET
    3 WICKED CURVEBALL`);
  F('school', `
    1 BACKPACK | It carries your books and your lunch
    1 GOOD BOOK | You can't stop reading it
    2 COMIC BOOK
    2 QUICK THINKING
    3 PUZZLING QUIZ
    3 VIVID IMAGINATION`);
  F('sports', `
    1 JUMP HIGH | You do this to reach the hoop
    2 BOWLING NIGHT
    2 JUMPING JACKS
    2 HIGH DIVE
    3 KNOCKOUT PUNCH
    3 COMEBACK WIN`);
  F('sayings', `
    1 GOOD NIGHT | You say it when the lights go out
    1 GOOD LUCK | You say it before a big game
    2 WHAT A HOOT
    2 GOOD JOB BUDDY
    3 HUMBLE OPINION
    3 OUT OF THE BLUE`);
  F('nature', `
    1 DEEP BLUE SEA | Whales swim in it
    2 CHILLY MORNING
    2 MIGHTY OAK
    3 FOGGY HARBOR
    3 HOWLING WIND`);
  F('music', `
    1 DRUM ROLL | It comes right before a surprise
    2 HAPPY DANCE
    2 LOUD MUSIC
    3 JAZZ QUINTET
    3 FUNKY BASS LINE`);
  F('holidays', `
    1 PARTY HORN | You blow it to make noise when it is time for cake
    2 MOVIE NIGHT
    2 PICNIC LUNCH
    3 UNEXPECTED GUEST
    3 GIFT EXCHANGE`);

  /* Lay a phrase out on the 12 x 4 board. Returns the rows, or null when it cannot fit. */
  function layout(text, cols = 12, rows = 4) {
    const words = text.toUpperCase().trim().split(/\s+/);
    if (!words[0] || words.some(w => w.length > cols)) return null;
    const wrap = width => {
      const out = []; let cur = '';
      for (const w of words) {
        if (w.length > width) return null;
        if (!cur) cur = w; else if (cur.length + 1 + w.length <= width) cur += ' ' + w; else { out.push(cur); cur = w; }
      }
      out.push(cur); return out;
    };
    const widest = wrap(cols);
    if (!widest || widest.length > rows) return null;
    // Same number of rows, but as evenly balanced as possible.
    let best = widest;
    for (let w = cols - 1; w > 2; w--) { const t = wrap(w); if (t && t.length === widest.length) best = t; else break; }
    return best;
  }
  window.PUZZLES = { cats: CATS, list: LIST, finale: FINALE, layout };
})();
