import { promises as fs } from 'node:fs';
import path from 'node:path';

const pack = {
  id: '1950s-food',
  title: '1950s Food',
  description: 'Guess classic 1950s foods, drinks, diners, and desserts from the image.',
  questions: [
    ['Which classic 1950s food is shown?', ['Cheeseburger', 'Taco', 'Sushi', 'Lasagna'], 0, 'Easy', 20, 'cheeseburger.svg'],
    ['Which classic 1950s drink is shown?', ['Milkshake', 'Espresso', 'Bubble Tea', 'Green Smoothie'], 0, 'Easy', 20, 'milkshake.svg'],
    ['Which diner food is shown?', ['Hot Dog', 'Paella', 'Kebab', 'Ramen'], 0, 'Easy', 20, 'hot-dog.svg'],
    ['Which side dish is shown?', ['French Fries', 'Rice Pilaf', 'Mashed Turnip', 'Couscous'], 0, 'Easy', 20, 'french-fries.svg'],
    ['Which 1950s dessert is shown?', ['Banana Split', 'Tiramisu', 'Macaron Tower', 'Crème Brûlée'], 0, 'Easy', 20, 'banana-split.svg'],
    ['Which classic pie is shown?', ['Apple Pie', 'Key Lime Pie', "Shepherd's Pie", 'Pecan Pie'], 0, 'Easy', 20, 'apple-pie.svg'],
    ['Which diner breakfast is shown?', ['Pancakes', 'Pizza', 'Falafel', 'Fish Tacos'], 0, 'Easy', 20, 'pancakes.svg'],
    ['Which breakfast food is shown?', ['Waffles', 'Nachos', 'Spring Rolls', 'Risotto'], 0, 'Easy', 20, 'waffles.svg'],
    ['Which classic food is shown?', ['Grilled Cheese Sandwich', 'Chicken Curry', 'Sushi Roll', 'Gyro'], 0, 'Easy', 20, 'grilled-cheese.svg'],
    ['Which soup is shown?', ['Tomato Soup', 'Miso Soup', 'Pho', 'Borscht'], 0, 'Easy', 20, 'tomato-soup.svg'],
    ['Which 1950s party food is shown?', ['Deviled Eggs', 'Dumplings', 'Bruschetta', 'Stuffed Grape Leaves'], 0, 'Medium', 25, 'deviled-eggs.svg'],
    ['Which party appetizer is shown?', ['Cheese Ball', 'Falafel Plate', 'Spring Rolls', 'Mini Quiches'], 0, 'Medium', 25, 'cheese-ball.svg'],
    ['Which 1950s food is shown?', ['Meatloaf', 'Chicken Tikka', 'Beef Pho', 'Tempura'], 0, 'Easy', 20, 'meatloaf.svg'],
    ['Which casserole is shown?', ['Tuna Noodle Casserole', 'Moussaka', 'Lasagna', "Shepherd's Pie"], 0, 'Medium', 25, 'tuna-noodle-casserole.svg'],
    ['Which 1950s-style dish is shown?', ['Green Bean Casserole', 'Pad Thai', 'Chicken Shawarma', 'Gnocchi'], 0, 'Medium', 25, 'green-bean-casserole.svg'],
    ['Which retro salad is shown?', ['Waldorf Salad', 'Caesar Salad', 'Greek Salad', 'Caprese Salad'], 0, 'Medium', 25, 'waldorf-salad.svg'],
    ['Which retro salad is shown?', ['Ambrosia Salad', 'Potato Salad', 'Pasta Salad', 'Coleslaw'], 0, 'Medium', 25, 'ambrosia-salad.svg'],
    ['Which 1950s gelatin dish is shown?', ['Jell-O Mold', 'Cheesecake', 'Fruit Tart', 'Rice Pudding'], 0, 'Medium', 25, 'jello-mold.svg'],
    ['Which 1950s gelatin dish is shown?', ['Lime Gelatin Salad', 'Guacamole', 'Pea Soup', 'Mint Ice Cream'], 0, 'Medium', 25, 'lime-gelatin-salad.svg'],
    ['Which dessert is shown?', ['Baked Alaska', 'Chocolate Fondue', 'Panna Cotta', 'Baklava'], 0, 'Hard', 30, 'baked-alaska.svg'],
    ['Which cake is shown?', ['Pineapple Upside-Down Cake', 'Black Forest Cake', 'Red Velvet Cake', 'Carrot Cake'], 0, 'Medium', 25, 'pineapple-upside-down-cake.svg'],
    ['Which dessert is shown?', ['Chiffon Cake', 'Brownie Sundae', 'Lemon Tart', 'Cannoli'], 0, 'Hard', 30, 'chiffon-cake.svg'],
    ['Which dessert is shown?', ['Ice Cream Sundae', 'Crêpe Suzette', 'Mango Sticky Rice', 'Fruit Sorbet'], 0, 'Easy', 20, 'ice-cream-sundae.svg'],
    ['Which frozen treat is shown?', ['Ice Cream Float', 'Iced Latte', 'Lemon Slush', 'Fruit Smoothie'], 0, 'Easy', 20, 'ice-cream-float.svg'],
    ['Which 1950s diner drink is shown?', ['Root Beer Float', 'Matcha Latte', 'Iced Tea', 'Hot Chocolate'], 0, 'Easy', 20, 'root-beer-float.svg'],
    ['Which 1950s diner item is shown?', ['Soda Fountain Drink', 'Bubble Tea', 'Energy Drink', 'Herbal Tea'], 0, 'Medium', 25, 'soda-fountain-drink.svg'],
    ['Which snack is shown?', ['Popcorn', 'Trail Mix', 'Pretzel Sticks', 'Nachos'], 0, 'Easy', 20, 'popcorn.svg'],
    ['Which candy is shown?', ['Candy Buttons', 'Chocolate Truffles', 'Caramel Apples', 'Licorice Wheels'], 0, 'Medium', 25, 'candy-buttons.svg'],
    ['Which candy is shown?', ['Wax Bottle Candy', 'Gummy Worms', 'Chocolate Coins', 'Marshmallow Peeps'], 0, 'Hard', 30, 'wax-bottle-candy.svg'],
    ['Which sweet treat is shown?', ['Cupcake', 'Éclair', 'Baklava', 'Cannoli'], 0, 'Easy', 20, 'cupcake.svg'],
    ['Which classic cookie is shown?', ['Chocolate Chip Cookie', 'Macaron', 'Fortune Cookie', 'Biscotti'], 0, 'Easy', 20, 'chocolate-chip-cookie.svg'],
    ['Which sandwich is shown?', ['Club Sandwich', 'Bánh Mì', 'Falafel Wrap', 'Panini'], 0, 'Easy', 20, 'club-sandwich.svg'],
    ['Which sandwich is shown?', ['Reuben Sandwich', 'Egg Salad Sandwich', 'Meatball Sub', 'Chicken Pita'], 0, 'Medium', 25, 'reuben-sandwich.svg'],
    ['Which sandwich is shown?', ['Sloppy Joe', 'Pulled Pork Bun', 'Falafel Burger', 'Chicken Wrap'], 0, 'Medium', 25, 'sloppy-joe.svg'],
    ['Which pasta dish is shown?', ['Spaghetti and Meatballs', 'Pad Thai', 'Ramen', 'Macaroni Salad'], 0, 'Easy', 20, 'spaghetti-and-meatballs.svg'],
    ['Which side dish is shown?', ['Mashed Potatoes', 'Fried Rice', 'Hummus', 'Polenta'], 0, 'Easy', 20, 'mashed-potatoes.svg'],
    ['Which vegetable side dish is shown?', ['Creamed Spinach', 'Roasted Eggplant', 'Kimchi', 'Steamed Bok Choy'], 0, 'Medium', 25, 'creamed-spinach.svg'],
    ['Which seafood dish is shown?', ['Shrimp Cocktail', 'Fish and Chips', 'Sushi', 'Clam Chowder'], 0, 'Medium', 25, 'shrimp-cocktail.svg'],
    ['Which appetizer is shown?', ['Pigs in a Blanket', 'Spring Rolls', 'Mozzarella Sticks', 'Garlic Bread'], 0, 'Medium', 25, 'pigs-in-a-blanket.svg'],
    ['Which party snack is shown?', ['Cheese and Crackers', 'Nachos', 'Samosas', 'Onion Rings'], 0, 'Easy', 20, 'cheese-and-crackers.svg'],
    ['Which retro party tray is shown?', ['Relish Tray', 'Sushi Platter', 'Tapas Board', 'Charcuterie Board'], 0, 'Medium', 25, 'relish-tray.svg'],
    ['Which classic breakfast is shown?', ['Bacon and Eggs', 'Avocado Toast', 'Granola Bowl', 'Breakfast Burrito'], 0, 'Easy', 20, 'bacon-and-eggs.svg'],
    ['Which canned-style food is shown?', ['Baked Beans', 'Chickpea Curry', 'Refried Beans', 'Lentil Stew'], 0, 'Easy', 20, 'baked-beans.svg'],
    ['Which boxed dinner food is shown?', ['Macaroni and Cheese', 'Beef Stroganoff', 'Chicken Alfredo', 'Pierogi'], 0, 'Easy', 20, 'macaroni-and-cheese.svg'],
    ['Which 1950s-style frozen dinner is shown?', ['TV Dinner', 'Bento Box', 'Lunch Tray', 'Picnic Basket'], 0, 'Medium', 25, 'tv-dinner.svg'],
    ['Which classic dessert is shown?', ['Rice Pudding', 'Gelato', 'Mochi', 'Pavlova'], 0, 'Medium', 25, 'rice-pudding.svg'],
    ['Which dessert is shown?', ['Cherry Pie', 'Pumpkin Pie', 'Lemon Meringue Pie', 'Banoffee Pie'], 0, 'Easy', 20, 'cherry-pie.svg'],
    ['Which diner dessert is shown?', ['Chocolate Malt', 'Iced Coffee', 'Fruit Punch', 'Vanilla Custard'], 0, 'Medium', 25, 'chocolate-malt.svg'],
    ['Which classic 1950s candy shop treat is shown?', ['Lollipop', 'Chocolate Éclair', 'Caramel Slice', 'Fruit Tart'], 0, 'Easy', 20, 'lollipop.svg'],
    ['Which retro diner setting is shown?', ['Soda Fountain Counter', 'Food Truck', 'Sushi Bar', 'Coffee Roastery'], 0, 'Easy', 20, 'soda-fountain-counter.svg']
  ].map(([question, options, correctIndex, difficulty, timeLimit, file]) => ({
    question,
    options,
    correctIndex,
    category: '1950s Food',
    difficulty,
    timeLimit,
    image: `/assets/questions/1950s-food/${file}`
  }))
};

const outDir = path.join(process.cwd(), 'public', 'assets', 'questions', '1950s-food');
const packPath = path.join(process.cwd(), 'data', 'question-packs', '1950s-food.json');

function svg(body, bg = '#fce7f3') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="${bg}"/><rect y="340" width="800" height="110" fill="#e2e8f0"/><ellipse cx="400" cy="350" rx="250" ry="48" fill="#94a3b8" opacity=".35"/>${body}</svg>`;
}

function plate(items, fill = '#f8fafc') {
  return `<ellipse cx="400" cy="300" rx="250" ry="80" fill="${fill}" stroke="#cbd5e1" stroke-width="8"/>${items}`;
}

function burger() { return svg(plate('<path d="M230 245c50-65 290-65 340 0z" fill="#f59e0b"/><rect x="215" y="245" width="370" height="32" rx="16" fill="#22c55e"/><rect x="220" y="275" width="360" height="34" rx="17" fill="#facc15"/><rect x="230" y="307" width="340" height="36" rx="18" fill="#7c2d12"/><path d="M245 344h310c-30 42-280 42-310 0z" fill="#d97706"/>')); }
function drink(color = '#f9a8d4', foam = true) { return svg(`<path d="M310 130h180l-35 210H345z" fill="${color}" stroke="#1f2937" stroke-width="8"/><path d="M330 125h140" stroke="#f8fafc" stroke-width="22" stroke-linecap="round"/>${foam ? '<circle cx="400" cy="105" r="36" fill="#fff"/><circle cx="430" cy="120" r="22" fill="#fff"/>' : ''}<path d="M455 80 505 35" stroke="#ef4444" stroke-width="10" stroke-linecap="round"/><circle cx="382" cy="80" r="18" fill="#dc2626"/>`); }
function hotDog() { return svg(plate('<path d="M215 260c80-60 290-60 370 0-45 55-325 55-370 0z" fill="#f59e0b"/><rect x="245" y="240" width="310" height="55" rx="28" fill="#b45309"/><path d="M275 262c55-25 170 25 250 0" fill="none" stroke="#facc15" stroke-width="12"/>')); }
function fries() { return svg('<rect x="290" y="225" width="220" height="130" rx="18" fill="#ef4444"/><path d="M310 225h180l-25 130H335z" fill="#f87171"/><g stroke="#facc15" stroke-width="18" stroke-linecap="round"><path d="M320 115v120"/><path d="M360 100v135"/><path d="M400 110v125"/><path d="M440 95v140"/><path d="M480 120v115"/></g>'); }
function pie(fill = '#dc2626') { return svg(plate(`<path d="M250 255c70-70 230-70 300 0v55H250z" fill="#d97706"/><path d="M275 258c65-38 185-38 250 0v34H275z" fill="${fill}"/><g stroke="#fef3c7" stroke-width="10"><path d="M290 245 505 300"/><path d="M350 220 545 270"/><path d="M510 245 295 300"/><path d="M450 220 260 270"/></g>`)); }
function stack(kind = 'pancakes') { return svg(plate(`<ellipse cx="400" cy="295" rx="165" ry="40" fill="#d97706"/><ellipse cx="400" cy="260" rx="150" ry="38" fill="#f59e0b"/><ellipse cx="400" cy="225" rx="135" ry="36" fill="#fbbf24"/>${kind === 'waffles' ? '<g stroke="#92400e" stroke-width="8"><path d="M305 210h190M290 245h220M320 280h160M335 195v105M395 190v120M455 195v105"/></g>' : ''}<rect x="375" y="190" width="50" height="30" rx="5" fill="#fde68a"/><path d="M420 205c45 20 35 72-10 83" fill="none" stroke="#92400e" stroke-width="12"/>`)); }
function sandwich(messy = false) { return svg(plate(`<path d="M250 225h300l-40 95H290z" fill="#f59e0b"/><path d="M275 250h250" stroke="${messy ? '#7f1d1d' : '#facc15'}" stroke-width="26"/><path d="M285 285h230" stroke="#f8fafc" stroke-width="18"/><path d="M245 315h310" stroke="#d97706" stroke-width="28" stroke-linecap="round"/>`)); }
function bowl(content = '#dc2626') { return svg(`<ellipse cx="400" cy="235" rx="190" ry="58" fill="#f8fafc" stroke="#cbd5e1" stroke-width="8"/><ellipse cx="400" cy="230" rx="160" ry="40" fill="${content}"/><path d="M240 245h320l-45 90H285z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="8"/>`); }
function eggs() { return svg(plate('<g><ellipse cx="300" cy="270" rx="70" ry="42" fill="#fff"/><circle cx="300" cy="270" r="22" fill="#facc15"/><ellipse cx="400" cy="255" rx="70" ry="42" fill="#fff"/><circle cx="400" cy="255" r="22" fill="#facc15"/><ellipse cx="500" cy="280" rx="70" ry="42" fill="#fff"/><circle cx="500" cy="280" r="22" fill="#facc15"/></g>')); }
function casserole(color = '#f59e0b') { return svg('<rect x="220" y="220" width="360" height="120" rx="25" fill="#38bdf8"/><rect x="250" y="200" width="300" height="110" rx="22" fill="' + color + '"/><g fill="#22c55e"><circle cx="315" cy="245" r="13"/><circle cx="405" cy="260" r="13"/><circle cx="480" cy="235" r="13"/></g>'); }
function gelatin(color = '#ef4444') { return svg(plate(`<path d="M270 300c20-95 240-95 260 0z" fill="${color}" opacity=".88"/><ellipse cx="400" cy="300" rx="130" ry="36" fill="${color}"/><ellipse cx="400" cy="232" rx="72" ry="25" fill="#fff" opacity=".55"/>`)); }
function cake(top = '#facc15') { return svg(plate(`<rect x="285" y="225" width="230" height="105" rx="26" fill="#f59e0b"/><ellipse cx="400" cy="225" rx="115" ry="40" fill="${top}"/><g fill="#dc2626"><circle cx="340" cy="215" r="13"/><circle cx="400" cy="205" r="13"/><circle cx="460" cy="215" r="13"/></g>`)); }
function sundae() { return svg('<path d="M310 180h180l-35 150H345z" fill="#bfdbfe" stroke="#1f2937" stroke-width="8"/><circle cx="355" cy="170" r="42" fill="#fde68a"/><circle cx="405" cy="150" r="42" fill="#f9a8d4"/><circle cx="455" cy="170" r="42" fill="#93c5fd"/><path d="M330 145c55 35 95 35 150 0" stroke="#7c2d12" stroke-width="12" fill="none"/><circle cx="405" cy="95" r="18" fill="#dc2626"/>'); }
function candyButtons() { return svg('<rect x="180" y="175" width="440" height="130" rx="18" fill="#f8fafc"/><g><circle cx="240" cy="215" r="16" fill="#ef4444"/><circle cx="300" cy="215" r="16" fill="#22c55e"/><circle cx="360" cy="215" r="16" fill="#3b82f6"/><circle cx="420" cy="215" r="16" fill="#eab308"/><circle cx="480" cy="215" r="16" fill="#f472b6"/><circle cx="540" cy="215" r="16" fill="#a855f7"/><circle cx="270" cy="265" r="16" fill="#f97316"/><circle cx="330" cy="265" r="16" fill="#14b8a6"/><circle cx="390" cy="265" r="16" fill="#ef4444"/><circle cx="450" cy="265" r="16" fill="#22c55e"/><circle cx="510" cy="265" r="16" fill="#3b82f6"/></g>'); }
function tray() { return svg('<rect x="180" y="170" width="440" height="170" rx="28" fill="#f8fafc" stroke="#94a3b8" stroke-width="8"/><path d="M400 170v170M180 255h440" stroke="#94a3b8" stroke-width="8"/><g fill="#22c55e"><rect x="220" y="205" width="110" height="26" rx="13"/><rect x="465" y="285" width="105" height="26" rx="13"/></g><g fill="#f97316"><rect x="475" y="205" width="80" height="22" rx="11"/><circle cx="290" cy="295" r="18"/></g><g fill="#111827"><circle cx="250" cy="285" r="16"/><circle cx="530" cy="220" r="16"/></g>'); }

function artFor(file) {
  if (file.includes('cheeseburger')) return burger();
  if (file.includes('milkshake')) return drink('#f9a8d4');
  if (file.includes('hot-dog')) return hotDog();
  if (file.includes('french-fries')) return fries();
  if (file.includes('banana-split')) return svg(plate('<path d="M210 285c80 55 300 55 380 0" fill="none" stroke="#facc15" stroke-width="36"/><circle cx="315" cy="245" r="45" fill="#fde68a"/><circle cx="400" cy="235" r="45" fill="#f9a8d4"/><circle cx="485" cy="245" r="45" fill="#93c5fd"/><g fill="#dc2626"><circle cx="315" cy="195" r="14"/><circle cx="400" cy="185" r="14"/><circle cx="485" cy="195" r="14"/></g>'));
  if (file.includes('pie')) return file.includes('cherry') ? pie('#dc2626') : pie('#f59e0b');
  if (file.includes('pancakes')) return stack();
  if (file.includes('waffles')) return stack('waffles');
  if (file.includes('grilled-cheese')) return sandwich();
  if (file.includes('soup')) return bowl('#dc2626');
  if (file.includes('deviled-eggs') || file.includes('bacon-and-eggs')) return eggs();
  if (file.includes('cheese-ball')) return svg(plate('<circle cx="390" cy="250" r="78" fill="#f59e0b"/><g fill="#78350f"><circle cx="360" cy="220" r="8"/><circle cx="415" cy="235" r="8"/><circle cx="380" cy="285" r="8"/></g><g fill="#facc15"><rect x="485" y="265" width="70" height="28" rx="6"/><rect x="490" y="305" width="70" height="28" rx="6"/></g>'));
  if (file.includes('casserole')) return file.includes('green') ? casserole('#84cc16') : casserole('#f59e0b');
  if (file.includes('salad')) return bowl(file.includes('ambrosia') ? '#f9a8d4' : '#bbf7d0');
  if (file.includes('jello') || file.includes('gelatin')) return gelatin(file.includes('lime') ? '#84cc16' : '#ef4444');
  if (file.includes('cake') || file.includes('alaska')) return cake(file.includes('pineapple') ? '#facc15' : '#f8fafc');
  if (file.includes('sundae')) return sundae();
  if (file.includes('float') || file.includes('malt') || file.includes('drink')) return drink(file.includes('root') || file.includes('chocolate') ? '#7c2d12' : '#38bdf8');
  if (file.includes('popcorn')) return svg('<rect x="300" y="230" width="200" height="125" fill="#ef4444"/><path d="M320 230h160l-25 125H345z" fill="#f8fafc"/><g fill="#fde68a"><circle cx="315" cy="190" r="24"/><circle cx="360" cy="170" r="28"/><circle cx="405" cy="185" r="30"/><circle cx="455" cy="170" r="26"/><circle cx="500" cy="195" r="24"/></g>');
  if (file.includes('candy-buttons')) return candyButtons();
  if (file.includes('wax-bottle')) return svg(plate('<g><rect x="245" y="210" width="55" height="110" rx="20" fill="#ef4444"/><rect x="335" y="210" width="55" height="110" rx="20" fill="#22c55e"/><rect x="425" y="210" width="55" height="110" rx="20" fill="#3b82f6"/><rect x="515" y="210" width="55" height="110" rx="20" fill="#facc15"/></g>'));
  if (file.includes('cupcake')) return svg(plate('<path d="M335 245h130l-22 85h-86z" fill="#f59e0b"/><path d="M325 240c20-80 130-80 150 0z" fill="#f9a8d4"/><circle cx="400" cy="175" r="16" fill="#dc2626"/>'));
  if (file.includes('cookie')) return svg(plate('<circle cx="400" cy="255" r="95" fill="#d97706"/><g fill="#7c2d12"><circle cx="365" cy="230" r="12"/><circle cx="420" cy="215" r="12"/><circle cx="445" cy="275" r="12"/><circle cx="375" cy="295" r="12"/></g>'));
  if (file.includes('sandwich') || file.includes('sloppy-joe')) return sandwich(file.includes('sloppy'));
  if (file.includes('spaghetti')) return svg(plate('<g fill="none" stroke="#fde68a" stroke-width="10"><path d="M280 260c80-60 160 60 240 0"/><path d="M300 290c70-50 130 50 220 0"/><path d="M250 240c110 80 210-75 300 0"/></g><circle cx="335" cy="250" r="28" fill="#7f1d1d"/><circle cx="450" cy="285" r="28" fill="#7f1d1d"/>'));
  if (file.includes('potatoes') || file.includes('spinach') || file.includes('beans') || file.includes('macaroni') || file.includes('pudding')) return bowl(file.includes('spinach') ? '#22c55e' : file.includes('beans') ? '#92400e' : file.includes('macaroni') ? '#facc15' : '#fef3c7');
  if (file.includes('shrimp')) return svg(plate('<circle cx="400" cy="255" r="65" fill="#dc2626"/><g fill="none" stroke="#fb7185" stroke-width="18"><path d="M300 210c-55 40-45 110 25 120"/><path d="M500 210c55 40 45 110-25 120"/><path d="M390 180c-40-35-90-20-105 25"/><path d="M410 180c40-35 90-20 105 25"/></g>'));
  if (file.includes('pigs-in-a-blanket')) return svg(plate('<g><rect x="245" y="235" width="120" height="48" rx="24" fill="#f59e0b"/><rect x="340" y="275" width="120" height="48" rx="24" fill="#f59e0b"/><rect x="435" y="235" width="120" height="48" rx="24" fill="#f59e0b"/></g><g fill="#7c2d12"><rect x="285" y="246" width="45" height="26" rx="13"/><rect x="380" y="286" width="45" height="26" rx="13"/><rect x="475" y="246" width="45" height="26" rx="13"/></g>'));
  if (file.includes('cheese-and-crackers')) return svg(plate('<g fill="#facc15"><rect x="250" y="240" width="70" height="55" rx="8"/><rect x="355" y="220" width="70" height="55" rx="8"/><rect x="460" y="250" width="70" height="55" rx="8"/></g><g fill="#d97706"><circle cx="325" cy="305" r="26"/><circle cx="430" cy="315" r="26"/><circle cx="535" cy="300" r="26"/></g>'));
  if (file.includes('relish-tray') || file.includes('tv-dinner')) return tray();
  if (file.includes('lollipop')) return svg('<circle cx="400" cy="175" r="85" fill="#f472b6"/><circle cx="400" cy="175" r="52" fill="#facc15"/><circle cx="400" cy="175" r="25" fill="#22c55e"/><path d="M400 260v105" stroke="#f8fafc" stroke-width="18" stroke-linecap="round"/>');
  if (file.includes('soda-fountain-counter')) return svg('<rect x="120" y="260" width="560" height="75" rx="22" fill="#ef4444"/><rect x="170" y="160" width="140" height="100" rx="18" fill="#38bdf8"/><rect x="490" y="155" width="130" height="105" rx="18" fill="#f8fafc"/><g fill="#111827"><circle cx="235" cy="370" r="26"/><circle cx="400" cy="370" r="26"/><circle cx="565" cy="370" r="26"/></g><path d="M515 125h80" stroke="#ef4444" stroke-width="12"/>');
  return bowl('#facc15');
}

await fs.mkdir(path.dirname(packPath), { recursive: true });
await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(packPath, JSON.stringify(pack, null, 2), 'utf8');
for (const question of pack.questions) {
  const file = path.basename(question.image);
  await fs.writeFile(path.join(outDir, file), artFor(file), 'utf8');
}
console.log(`Generated ${pack.questions.length} 1950s food questions and images.`);
