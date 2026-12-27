// The three founders on the delivery scooter. Positions are pixels in
// assets/founders-sidecar.png: `area` is what you can hover and `head` is where
// the name sits. Each also has a full-body picture, assets/<id>.png, for the card.
export const artSize = { width: 1268, height: 964 };

export const founders = [
  { id: 'founder-driver', name: 'Aniket Shah', role: 'Co-founder and CEO at Swish',
    profile: 'https://in.linkedin.com/in/aniketshah30',
    area: [135, 55, 375, 660], head: [365, 55] },
  { id: 'founder-pillion', name: 'Ujjwal Sukheja', role: 'Co-founder at Swish',
    profile: 'https://www.linkedin.com/in/ujjwalsukheja/',
    area: [510, 0, 225, 590], head: [625, 5] },
  { id: 'founder-sidecar', name: 'Saran S', role: 'Co-founder at Swish',
    profile: 'https://www.linkedin.com/in/saranonearth/',
    area: [665, 222, 330, 420], head: [865, 222] },
];
