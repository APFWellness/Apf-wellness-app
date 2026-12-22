-- Import APF Trainerize custom exercises and demo videos.
-- Idempotent: existing names are updated in place, and new rows use deterministic ids.

create table if not exists trainerize_custom_demos (
  production_id uuid primary key,
  preview_id uuid not null,
  name text not null,
  name_key text not null,
  video_url text,
  cues text not null default ''
);

truncate trainerize_custom_demos;

insert into trainerize_custom_demos (production_id, preview_id, name, name_key, video_url, cues) values
  ('6bbf8d0c-de0d-58b4-a0ab-2b1fbaa4e759', 'b78254e1-4993-5e83-98e8-0abeed7de370', '1 1/14 Air Squat', '1 1/14 air squat', 'https://www.youtube.com/watch?v=6M7h_ba5sio', ''),
  ('749e3903-079c-51e9-9333-7c8f4304ef53', 'a7737e32-4f2c-577e-817a-de5c85cc2ef2', '1.5 Barbell Hip Thrust', '1.5 barbell hip thrust', 'https://www.youtube.com/watch?v=1mZsLYQkvv8', ''),
  ('96ef02e6-6b4a-5e0f-8e7b-e48e9d0feb58', '47d79290-d0b3-5637-9988-2aa6dfb8a0ed', '1.5 Chinup', '1.5 chinup', 'https://www.youtube.com/watch?v=_WNZhIFYNvs', 'Only add weight vest if not hard enough on it''s own'),
  ('8067bf65-7e67-528d-8f93-b748f09e0ca1', '7869d77b-5172-54b4-8cd9-fe1809e24264', '1.5 Goblet Squat', '1.5 goblet squat', 'https://www.youtube.com/watch?v=K7wLaKulflg', ''),
  ('1cf320f5-0f9f-5368-9ca5-731a852aaafc', '811ffcc0-7c8d-5252-8496-569bc1314cd0', '1.5 Side Lateral Raise', '1.5 side lateral raise', 'https://www.youtube.com/watch?v=h3cDReVP6gA', ''),
  ('55da0792-de2f-5bd1-a657-2f9a8e09aa32', 'a735e425-14c3-5df4-8e86-2328ddc205ff', '1/2 Kneeling 3 Way Hip Rock', '1/2 kneeling 3 way hip rock', 'https://www.youtube.com/watch?v=935-zh6UqNo', ''),
  ('9b368bd6-8715-551d-86bd-fd9eb879caeb', '203e2170-20e2-586f-8c6a-904f537ca95a', '3 Way Band Abductions', '3 way band abductions', 'https://www.youtube.com/watch?v=xDMmSS-qV_M', ''),
  ('6bbd55fe-110f-55fa-820f-eed61800ae54', '6eeed99d-3443-51b6-91de-e4f6865eb719', '3 Way Banded Cha Cha', '3 way banded cha cha', 'https://www.youtube.com/watch?v=3SOcMYQWbDU', ''),
  ('f99e02d9-247a-5fe6-a315-ca1941aad47f', '80a91873-a2f7-501e-ac85-692e064080d5', '3 Way Calf Raise', '3 way calf raise', 'https://www.youtube.com/watch?v=-REeqQhn9No', ''),
  ('2674b16a-2720-504d-8f59-697869ac5965', '2ddad4af-4a12-54a0-aa27-486b4909c35b', '3 Way Crunch', '3 way crunch', 'https://www.youtube.com/watch?v=ahiTYwdYPjc', ''),
  ('dc683269-1095-51b1-ac0f-67ff0f144adf', '63e59c41-24e9-54e2-883c-4d708bb3492d', '3 Way Mountain Climber', '3 way mountain climber', 'https://www.youtube.com/watch?v=0_acNtDEyWU', 'Place both hands on the yoga mat shoulder-width apart and both feet together behind you, resting on the balls of your feet. Gently draw your ribs to your hips to engage your core. This is your starting position.
Keeping your right foot on the floor, bend your left knee and bring it in towards your chest. Extend your left leg to return to the starting position. Keeping your left foot on the floor, bend your right knee and bring it in towards your chest. Extend your right leg to return to the starting position.
Keeping your right foot on the floor, bend your left knee and bring it into your chest and towards your right elbow. Extend your left leg to return to the starting position. Keeping your left foot on the floor, bend your right knee and bring it into your chest and towards your left elbow. Extend your right knee and return to the starting position.
Keeping your right foot on the floor, bend your left knee and draw it forwards and outwards towards your left elbow. Extend your left leg to return to the starting position. Keeping your left foot on the floor, bend your right knee and draw it forwards and outwards towards your right elbow. Extend your right leg to return to the starting position. Continue this sequence of close, cross and wide mountain climber for the specified number of repetitions. Each movement of your leg is 1 rep. This means there are 6 reps in each sequence for the 3-way mountain climber.'),
  ('e59949a0-0081-5a07-a463-b5267d205ad8', 'afbb9dbf-bdff-5feb-8e2e-801952a688d6', '3 Way Pushups', '3 way pushups', 'https://www.youtube.com/watch?v=sd3VtEf9yD8', ''),
  ('408c4fb2-433b-5c15-b575-edee8adaddc0', '3a3d5961-7603-5e3c-ab8c-a03a1e97f93a', '45 degree Bicep Curl', '45 degree bicep curl', 'https://www.youtube.com/watch?v=tvEuuxCyJPs', ''),
  ('0672a156-1900-507e-8adb-ecb644402d51', '96d0cbbd-17ed-5d73-bd6e-f8226e6c0999', '45 Degree Hyperextension', '45 degree hyperextension', 'https://www.youtube.com/watch?v=lZqlmQWRO_s', ''),
  ('8906226c-c72c-522f-abd2-90dbf71e9f60', '7681816d-86f8-55cf-9ac6-5d8e78842a57', '90 90 Stretch', '90 90 stretch', 'https://www.youtube.com/watch?v=t4Zz6-aG8Iw', ''),
  ('c4da4fa3-f504-53dd-832b-2149aadba563', '469ca3f6-cc84-584a-93ba-0286e86616d5', '90:90 Internal Hip Rotation Lift off', '90:90 internal hip rotation lift off', 'https://www.youtube.com/watch?v=xUgcAZJ_PDE', ''),
  ('4ce2f8f6-ebb7-50e6-b401-be3b76252a49', '3a7243e9-449d-5ccc-81c4-594135e3d7e6', '90/90 Breating Feet on Wall', '90/90 breating feet on wall', 'https://www.youtube.com/watch?v=qpWjZ1hV1Y8', ''),
  ('cd4eb1b7-64a5-5e2e-a041-202978d44a55', '89f24725-8e51-54a0-8d2a-2228f18c00e5', 'Ab Bracing', 'ab bracing', 'https://www.youtube.com/watch?v=StNW-a-cnmw', ''),
  ('c3a88fe9-2fdc-5ede-97f5-6d39010a6a4f', 'c9527360-3e1d-5bd7-a2a3-97988a0665e6', 'Ab Curl Roll Up', 'ab curl roll up', 'https://www.youtube.com/watch?v=GuLGp_wZsaM', ''),
  ('95d829d0-82dc-5a41-8129-6767aefbe9d4', '977244ec-ee4f-5715-b585-f2c8c9fb3832', 'Ab Walkout', 'ab walkout', 'https://www.youtube.com/watch?v=VP3KULhzsvk', ''),
  ('85f2c040-3a78-5e85-a113-b235729ca4ad', '189a75e2-1a52-566e-bf66-65cd721623a8', 'Ab Workout for Diastasis Recti and Pelvic Floor', 'ab workout for diastasis recti and pelvic floor', 'https://www.youtube.com/watch?v=u4z7sBiGFA8', ''),
  ('d1cfc3ad-702c-5116-9c00-a4cd6e009e9d', '9d694022-76f9-5e5a-80c9-b1e3bb344d67', 'Abdominal Contraction', 'abdominal contraction', null, 'Contract your rectus abdomens and obliques to cinch down the waist into a hard contraction. Take shallow breaths in through the nose and out through the mouth. Hold the contraction for 15-20 Seconds. That is one set'),
  ('e6f03546-f498-524a-b395-4f4608bfda06', 'd2839e77-7560-5eb3-b9cd-569d35653e86', 'Abdominal Vacuum', 'abdominal vacuum', 'https://www.youtube.com/watch?v=r6Q1IWCveLc', ''),
  ('50b975a5-310b-5d59-b7d4-ba535e5a68a2', '976e26d3-0f3d-5226-b458-6fb3bd86d24d', 'Abductor Bridge', 'abductor bridge', 'https://www.youtube.com/watch?v=qV0sjTwJpiY', ''),
  ('2241f4e0-8325-50b3-a832-715701eb4a9c', '448edf13-41df-5089-beb5-3cca4c64b27d', 'Active', 'active', null, 'Any activity, run, jog walk, hike, bike, swim'),
  ('b286184b-4771-5704-b739-f497320af920', '0b549321-a98d-58dc-898c-99917df8aa73', 'Active Frog', 'active frog', 'https://www.youtube.com/watch?v=Rka8lUyn7tc', 'Lie on your back with your arms out the side, palms up, and hands relaxed.
Bend your knees and place the insides of your feet together.
Center your feet along the mid-line of your body and let your knees drop slowly down to the sides.
The soles of your feet should now be touching.
Raise your knees slowly back to the starting position.
Repeat as directed on your menu.'),
  ('09cf1050-04a9-5aa9-a101-47bcee671f94', 'e226cdf2-d850-547a-80a9-03d95edf7341', 'Adductor Ball Squeezes', 'adductor ball squeezes', 'https://www.youtube.com/watch?v=PHP6qsMq-NQ', ''),
  ('4c3340d7-bbbd-57c7-a028-786062e94c5c', '40114bdd-0cbe-50d4-80eb-4df554e70f7c', 'Adductor Bridge', 'adductor bridge', 'https://www.youtube.com/watch?v=2D62eucWgs0', ''),
  ('4f404ad9-1390-5122-9704-ae4aa4e826df', '8a4dc29e-24df-5fcb-bbb3-fa33803c447e', 'Adductor Machine', 'adductor machine', 'https://www.youtube.com/watch?v=CjAVezAggkI', ''),
  ('7eabdbc3-b1c0-52e4-9502-d9ae54874cb5', '40ea3bc3-84c4-529e-9d8c-da1a54fd89d2', 'Adductor Release', 'adductor release', 'https://www.youtube.com/watch?v=5pOHZD6viuk', ''),
  ('970bfa1a-a98f-50f9-b107-14dcb47612b4', 'c96256ca-d9ce-5b8f-a46e-8758544a5519', 'Aipa Row', 'aipa row', 'https://www.youtube.com/watch?v=YCFNQ3o0_wk', 'https://youtu.be/YCFNQ3o0_wk'),
  ('4bdcb66e-16ae-521d-9ce5-37b338ffec2f', '390fbc74-caf3-5866-a281-78c657c8f3e0', 'Airbench', 'airbench', 'https://www.youtube.com/watch?v=Hr2UNnRzDpc', 'Stand with your back against a wall with feet and knees hip width apart and feet pointed straight.
Walk your feet away from the wall while sliding your body down at the same time.
You will be "seated" in an invisible chair, with your knees bent to 105 degrees.
Your hips are just slightly higher than your knees; your ankles are slightly ahead of your knees.
Your lower back should be completely flat against the wall.
Your arms can hang down to your sides, or rest your hands gently on your lap.
Hold as directed on your menu.
Keep the weight in your heels, do not press forward on your toes.
DO NOT DO THIS E-CISE IN SOCKS!
DO THIS EXERCISE IN ATHLETIC SHOES OR ON A YOGA MAT!
Fun Facts
A key component in walking is Quad strength. In this E-cise we are increasing the strength of this muscle group.'),
  ('c2e4fae3-d0ec-53e7-a26e-0d2980e41e0f', 'b07f4d5a-d13b-5e36-88d2-02836c69934b', 'Alt Curtsey Lunge', 'alt curtsey lunge', 'https://www.youtube.com/watch?v=iv_BTx_Ls0I', ''),
  ('fb96f965-06e3-5e78-a92b-fc15c8f9fa4f', 'ebb668b0-6dbf-5242-a7ae-761f856bd96a', 'Alt Lying Toe Touch', 'alt lying toe touch', 'https://www.youtube.com/watch?v=NOb7EW_q_yg', ''),
  ('84b8eaed-1120-50fd-a089-9a174161bc98', '78b9e479-a5a4-5e71-bf3e-764d9444a5d7', 'Alt Reverse Lunge w/Bicep Curl', 'alt reverse lunge w/bicep curl', 'https://www.youtube.com/watch?v=BLh7puNA2RA', ''),
  ('5b190865-9688-56e5-a973-94e86c35cf56', '9d71b4f0-cad7-5b5a-8353-33241208a02f', 'Alt Single Arm Dead Hang', 'alt single arm dead hang', 'https://www.youtube.com/watch?v=6HGqLR9qrcI', ''),
  ('0b791db3-b96b-5218-84df-b396e0ee08d3', '8ed066a8-fa16-58fb-a4d8-5901a98ebfa6', 'Alternating Lateral Lunge', 'alternating lateral lunge', 'https://www.youtube.com/watch?v=KokacN8Imp8', ''),
  ('dbabd1dd-309c-5180-b78c-57fe4b8e8673', '5d8bd6cd-2d5a-5566-974e-23c32c2847ef', 'American Deadlift', 'american deadlift', 'https://www.youtube.com/watch?v=OAVMj6GJwfY', ''),
  ('2f7e38a4-9ce3-51b0-aced-4fb4beaf674b', 'db47ec39-0b4d-50f7-bede-c7a31726671c', 'Ankle Mobilization', 'ankle mobilization', 'https://www.youtube.com/watch?v=5tLAKC1kZBk', 'Affix a thick "monster band" to a stable object about 0 - 6" from the floor.
Place the band over the talar neck, in an angle of the ankle (just inferior to the lateral and medial malleolus).
This technique cannot be done with shoes on.
Face away from the stable object, creating an anterior to posterior pull.
Place the affected leg on a step 12" - 18" high.
The low position of the band will help keep the band on the talus and prevent it from sliding proximally.
Internally rotate the foot of the mobilizing leg so that the 5th metatarsal (pinky toe) is pointing forward.
With the affected foot maintaining flat on the step, move forward until the affected ankle is at end-range dorsiflexion.
The unaffected leg should be lateral and just posterior to the ankle being mobilized, and nearly all bodyweight should be shifted onto the unaffected leg.
Weight-bearing on the ankle to be mobilized will add additional compression forces that may make mobilization more difficult.
Place extended arms on a wall, equipment, or dowel for added stability.
Gently rock the hips back and forth, using the gluteus maximus of the unaffected side. Although the goal is to oscillate at end range dorsiflexion, it is helpful to cue "thrusting the knee forward of the affected leg while keeping the foot flat".
Continue oscillating 2 - 3", at a tempo of 1 - 2 oscillations per second, for 15 - 30 seconds.
Reassess
Lateral Mobilization: This same technique can be done with the band over the inside of the talus (just inferior to the medial malleolus), facing parallel to the stable object, perpendicular to the band, creating a medial to Lateral force.'),
  ('b55a8600-f580-56c4-aef9-2413c250ccfd', 'a7658fd1-c2be-57bd-8597-f34d6f01a6cf', 'Around the World Squat', 'around the world squat', 'https://www.youtube.com/watch?v=csPvIZ2AMck', ''),
  ('d85ede6c-ba6f-5add-9dc2-e21a95de9884', 'f00747ce-45af-5127-82a2-121fb49be43f', 'Assisted Hip Lift Lying Position', 'assisted hip lift lying position', 'https://www.youtube.com/watch?v=yiLxzrofzzo', ''),
  ('32daf038-c4a6-52a6-87b2-5c17cc264182', 'a530f887-fca9-55b0-ba64-e955a76dd69c', 'ATG Split Squat', 'atg split squat', 'https://www.youtube.com/watch?v=qfpkwZlG-cs', ''),
  ('13f68e88-1e47-5961-b437-06c77ee54c2d', '2ea5a7ad-99f2-5b3a-9c60-694cffde7807', 'B Stance RDL with Rotation', 'b stance rdl with rotation', 'https://www.youtube.com/watch?v=TSxoFShbHOk', ''),
  ('6fd573b2-1395-523e-af40-ded1a5346e9d', '8fd2e771-b463-5474-9bee-993ff0e962a6', 'Back Widow', 'back widow', 'https://www.youtube.com/watch?v=Ya9dwTMQJOM', ''),
  ('c79d9f65-35fd-5077-875a-2169dd9cc19c', '2be7ae14-8116-5ece-b534-aa3578c3403e', 'Balance on One Leg', 'balance on one leg', null, 'Stand next to a chair or wall... or in between a doorway.

Lift one leg off the floor, bending it behind you.

If you''re not steady on your feet, use one hand to hold on to the chair, wall, or doorway.

Keep the knee of your standing leg straight.

Try to balance for up to 30 seconds.

Then rest for up to 10 seconds, if you need to.'),
  ('08f74012-b649-59d1-933b-347654089503', 'ab8d291b-8a8f-507a-93e1-d2ed64610238', 'Balancing Butterfly Pose', 'balancing butterfly pose', 'https://www.youtube.com/watch?v=IhVxASZIX40', ''),
  ('8013e5e3-2131-55de-92cd-b934d196ee4c', '72c74e4a-fa9d-5aff-a49a-327a19126bb7', 'Ball Release Illiacus', 'ball release illiacus', null, 'Ball release iliacus (inside wing of hip bone) 1 min each side'),
  ('9bc4e376-1418-5cc9-bec5-2cda43a722a0', '70eaffb5-b35c-5f9c-ae2c-f60cbe3e6116', 'Ball Release Psoas', 'ball release psoas', 'https://www.youtube.com/watch?v=GReGKB8RvZQ', ''),
  ('91434504-cee4-59b5-8e2a-790076cdbdf3', 'cf70a70b-65cb-545e-9473-00f5ff3f8980', 'Ball Release Under Rib Cage', 'ball release under rib cage', null, 'Ball release under rib cage, each side and middle 1 min each'),
  ('0e10768f-7d1f-5344-a263-3e565886140f', 'f6f77a52-f6f9-59c4-8b19-023add43f694', 'Ball Slam', 'ball slam', 'https://www.youtube.com/watch?v=ePo39a3mSfk', ''),
  ('6953d974-68f8-5e09-8a9b-d22a5968c53c', '90d7e8e9-cd10-551c-9222-d01d920d1420', 'Band Assisted Pull Up', 'band assisted pull up', 'https://www.youtube.com/watch?v=ZHllQTJf7eA', ''),
  ('8acd8c76-d77d-54ce-bb9a-4e129afc5572', 'f9ee76d6-80e8-58a5-8cdc-51f2d12380a2', 'Band Circles', 'band circles', 'https://www.youtube.com/watch?v=fE3OGCUe7BE', ''),
  ('3c0a902b-96fb-5a9c-81b3-8e11e42abce7', '24d6c596-ca40-5613-905d-fbc84849d2cf', 'Band Crossover', 'band crossover', 'https://www.youtube.com/watch?v=IKTBEgjnCJA', ''),
  ('94adc7dd-4905-5831-8a3d-0a5f6d0e9e04', '8a504526-df13-577c-b7ce-1d69e10589e9', 'Band Dead Bug', 'band dead bug', 'https://www.youtube.com/watch?v=cOhUcw5h_So', ''),
  ('196e1c11-6b12-51bd-844d-234226de430e', 'f70f1183-cda2-5700-bf3a-4f9fcb3cae51', 'Band Pull Apart w/Rotation', 'band pull apart w/rotation', 'https://www.youtube.com/watch?v=NJZcRQYNunc', ''),
  ('228489f6-b2de-5af0-910f-cbedf6d24206', '35abdfe7-f4a4-5a62-ae4b-fda6215715f1', 'Band Pull-Apart', 'band pull-apart', 'https://www.youtube.com/watch?v=I2RAu0JicUQ', 'Hold a band about shoulder width apart, with elbows slightly locked. Without changing the angle of your elbows, use the muscles between your shoulder blades to pull the band apart.

A wider grip is easier and the closer you get the harder it is.'),
  ('9fdeb948-598c-552e-96c6-274fa8092920', '9c05781f-da77-512c-b5b2-af54c3f7159d', 'Band Rear Delt and Press', 'band rear delt and press', 'https://www.youtube.com/watch?v=IyUtiH6NQuc', ''),
  ('6af3ec5a-c91b-5a1b-a7d1-c8c2260d0ed5', '4b379e2d-9b66-56b3-a35b-b3dc970a2afa', 'Banded 45 Degree Back Toe Tap', 'banded 45 degree back toe tap', 'https://www.youtube.com/watch?v=YAE_Zzn3EiM', ''),
  ('b2321aad-9191-5777-89ca-12c99dc1396b', '6e848d53-dda8-5174-aa2f-1cf7e261a475', 'Banded Barbell Hip Thrust', 'banded barbell hip thrust', 'https://www.youtube.com/watch?v=1SMcV-yzl4w', ''),
  ('3d3cca01-b938-5916-a399-717d1ba026bb', 'bdad8759-5cdd-50e0-b531-0402f05f6e75', 'Banded butterflies', 'banded butterflies', null, ''),
  ('d2b0f2aa-685a-518a-bdd1-a12c5e99a581', 'd8ecbd67-59a1-5162-94f2-117c67aaf323', 'Banded Cha Cha', 'banded cha cha', 'https://www.youtube.com/watch?v=SOmd683e2Y8', ''),
  ('ff9ec5d7-1802-5638-aaa8-9b94a7213874', '9594bd64-b887-5b12-89bd-9b4b89adec7c', 'Banded Deadbug', 'banded deadbug', 'https://www.youtube.com/watch?v=cOhUcw5h_So', ''),
  ('b6627306-eee3-5846-bf8a-aced19e05bf8', 'a1b5fb8d-c5c2-558f-b207-2b94a5409ba2', 'Banded Donkey Kick', 'banded donkey kick', 'https://www.youtube.com/watch?v=a8f_Av697uw', ''),
  ('78136836-b26d-5275-be0a-e2ed9e60d4f6', 'c40f932d-c274-59c6-9d4c-2d4020caaa9a', 'Banded Hip Loaded Single Leg Deadlift', 'banded hip loaded single leg deadlift', 'https://www.youtube.com/watch?v=bBLNcOxzgzY', ''),
  ('7b73ab2d-0d02-51cf-920e-2cacb94c0cd2', 'cfbd2ee8-cf59-5046-8c74-410b2b3a10a0', 'Banded Hip Thrust', 'banded hip thrust', 'https://www.youtube.com/watch?v=RVgK4z8RWAw', ''),
  ('882c3c9a-af5f-570a-9ed4-c90c9f3ca87b', '7eb1d20d-6322-54f7-bc60-698b51847803', 'Banded Lat Pulldown', 'banded lat pulldown', 'https://www.youtube.com/watch?v=3iBGV6igIaw', ''),
  ('0b86f9a6-bb22-547d-a5e1-70697f4b63d4', 'eb534272-d19f-50e7-be4d-08a501f7947f', 'Banded Leg Curl', 'banded leg curl', 'https://www.youtube.com/watch?v=LtTcXXgeRYo', ''),
  ('27c36db7-56e0-5533-b219-ed710b262a5e', '0137ae85-5c7c-50f9-83eb-f6cda5acf321', 'Banded Lumbar and Hip Distraction', 'banded lumbar and hip distraction', 'https://www.youtube.com/watch?v=PlMoaUDids4', ''),
  ('87a6d3f3-a906-542e-b366-3f02c7698930', 'ae6659b5-18ca-53eb-b591-200952705363', 'Banded Pull Through', 'banded pull through', 'https://www.youtube.com/watch?v=xXr2Jpk6K50', ''),
  ('34f70512-3f3f-5182-8de4-b1333892cdb3', 'c66b8cf2-19c2-52b9-a882-f62cd6d031d5', 'Banded Quad Extension', 'banded quad extension', 'https://www.youtube.com/watch?v=plJA429-BWs', ''),
  ('0cbe9d24-d111-5cf2-8256-215368d7367c', 'dc82a3e8-c60b-5211-b1d9-78fd55e8b920', 'Banded Reverse Nordic Curl', 'banded reverse nordic curl', 'https://www.youtube.com/watch?v=WIuA2U8Gv_o', ''),
  ('d6bcd7d4-0b34-5b83-91db-266aef04fae8', '8911a356-82f4-584a-be4e-8e7f9bfb8c10', 'Banded Romanian Deadlift', 'banded romanian deadlift', 'https://www.youtube.com/watch?v=RmQEoQfwdME', ''),
  ('5f1cd144-643c-53ab-b3b8-1eab6362cad8', 'd477873e-c59c-556c-b447-f43f5636dc2b', 'Banded Squat', 'banded squat', 'https://www.youtube.com/watch?v=eHaKp77EL1Q', ''),
  ('b77c6330-5d11-5aa9-a40c-68e5d2379c21', '7571b7a5-a530-5ade-8f5f-09e7ebb5c212', 'Banded Standing Hip Abduction', 'banded standing hip abduction', 'https://www.youtube.com/watch?v=WP5cTBxYi9k', ''),
  ('dbe9d7db-021a-523e-b381-5e6889f5ddb5', '3adb977a-e8e3-53ed-8c4b-d0f773fbef48', 'Banded Straight-Arm Lat Pulldown', 'banded straight-arm lat pulldown', 'https://www.youtube.com/watch?v=HA5EYMMrxH8', ''),
  ('81dca837-36e7-500c-90bd-5095750ae41f', '8b610538-118b-58ff-b616-66c89476b273', 'Banded Supine Abduction', 'banded supine abduction', 'https://www.youtube.com/watch?v=yV-TXkkvV1E', ''),
  ('84b755cd-fbbd-57ea-89c5-61986b248810', '52ae8967-1eed-5aac-a223-e5d62e66220d', 'Banded Supine Lat Pulldown', 'banded supine lat pulldown', 'https://www.youtube.com/watch?v=ociHYRHlpss', ''),
  ('12721691-d2a9-5f6f-a2aa-660d1a9b5490', 'bf421994-c8f1-5b98-8593-840237c8dad6', 'Banded Tricep Pulldown', 'banded tricep pulldown', 'https://www.youtube.com/watch?v=yBPhFWPQHtw', ''),
  ('77074d4a-54d3-56b3-8285-ed2878db3fa7', '132abb57-397c-54fb-b01f-bbeb1fd46597', 'Barbell Floor Press', 'barbell floor press', 'https://www.youtube.com/watch?v=PpiqWNY52M0', ''),
  ('7f1c6aa6-886e-557f-af1f-f31160f0f049', '52d52513-a52b-545c-b255-d7f8c3cc5189', 'Barbell Hack Squat', 'barbell hack squat', 'https://www.youtube.com/watch?v=EdtaJRBqwes', ''),
  ('ca810548-b1ab-5240-a63d-e5b21400259d', '905894f5-a2cb-5d74-8fd5-1111c4dbe0a7', 'Barbell Hip Thrust on Bosu Ball', 'barbell hip thrust on bosu ball', 'https://www.youtube.com/watch?v=7E0WC6Ju5AQ', ''),
  ('7de644e1-91d2-5fef-8525-0643028c94dd', '6769526b-50c7-528d-a180-6baa48751b34', 'Barbell Hip Thrust w/Hip Thrust Pad', 'barbell hip thrust w/hip thrust pad', 'https://www.youtube.com/watch?v=8eZ0nhfSe6Q', ''),
  ('842e91a4-49f8-5dc3-80ab-205cdaea48a1', '78ec8595-5066-5466-b74b-85d59a4d514c', 'Barbell Reverse Curl', 'barbell reverse curl', 'https://www.youtube.com/watch?v=eGMP9i0tnL8', ''),
  ('fc448700-6e22-5113-906c-82a6e28070fe', '71ee4a18-cbf6-5094-a61f-ef6c242af3e0', 'Barbell Seated Calf Raise', 'barbell seated calf raise', 'https://www.youtube.com/watch?v=6l9xf8V1kkA', ''),
  ('490f6704-ed86-541a-9f44-99c4b6adf9c5', 'e0d9917f-d5b9-5a85-a0bf-88b825fcd5d8', 'Basketball Throw', 'basketball throw', 'https://www.youtube.com/watch?v=4LiaGbtE_Ao', 'KNEE PLACEMENT
This is pretty straight forward. You have to spread your knees apart to provide a stable base for everything else you are doing with the rest of your body. You should position your knees a comfortable distance apart. If you use a 1-inch mat to cushion your knees, which is permitted, be sure to have the mat under your feet as well because if your knees are higher in relation to your feet, it will be more difficult to bend your torso backward as far as possible. Or you can simply tough it out and don’t use a mat at all.

LEFT ARM MOVEMENT
In this event, put your left arm to work (don’t let it just dangle on your side)! The left arm helps to rotate your body radially as well as forward. Place your left hand (my DS made a fist) over your right clavicle and, in a violent jerking motion, move your left elbow down and to the left to twist your body to the left and to bring your upper torso forward. At first, my DS just used his left elbow to twist his body to the left (with his elbow moving horizontally in relation to the ground). But then he figured out that he could gain a few more feet by jerking the left elbow slightly downward as well, so that the left elbow was not only helping twist his torso to the left but was also helping move the upper torso forward.

BODY TORSO MOVEMENT
You must also utilize your torso to master this event – it is NOT simply about arm and shoulder strength. Exercises should be incorporated in your workout routine that are specifically aimed at strengthening your abdominal muscles as well as your lower back muscles (these muscles, surprisingly, will also help enormously with pull-ups). As you arc your body backward, you have to bend back as far as possible – WAY BACK – to provide as much forward movement as possible (it is sort of like an airport runway – the longer the runway, the bigger the plane that can take off on it). As you bring your torso forward, you have to simultaneously twist your torso to the left so that your right shoulder is not only moving forward but also gaining additional speed because you are twisting your body to the left.

The other thing that has apparently worked for many, including my DS, is to twist your torso from left to right a few times before you throw. This helps build up “rotational energy” that can be released when you actually throw the basketball.

Here is an important point: My DS improved his distance by no less than 15 feet by simply delaying bringing his right arm forward a split fraction of a second so that his torso was 2/3 of the way twisted to the left and was 2/3 of the way forward before setting the right arm in motion (the final 1/3 happens in both the forward and radial motion when the right arm is actually set into motion). This is a motion that javelin throwers and soccer goalies understand well. Do a search on YouTube for tips designed to help javelin and shot-put throwers and soccer goalies improve their distance. Also check out the video below related to “trebuchet catapulting” action.

RIGHT ARM MOVEMENT
First off, the basketball should rest on your wrist and NOT your right palm. Use the fingers of your right throwing arm to balance the ball on your right wrist. If it rests on your palm, then there is a higher likelihood that (1) you won’t be able to bend back as far without having the ball fall out of your hand, and (2) as you release the ball, your palm and fingertips will cause the ball to spin, thereby transferring some of the forward energy that makes the ball go farther to a spinning action which adds nothing to the distance of your throw – even this simple tip can add seven inches to your throw, which can mean the difference between passing or failing the basketball event (distance is recorded to the nearest FOOT, not inch).'),
  ('92459827-adea-5b54-87b0-10128a28805b', 'cfe6e3f4-c729-57fa-85be-ef2db394707c', 'Battle Rope Snakes', 'battle rope snakes', 'https://www.youtube.com/watch?v=mMZN4e66K_c', ''),
  ('27baf4bb-a0cc-531d-9d67-f94a6deaf125', 'e87b1e22-bd33-537d-b2e4-12066f340940', 'Bear Roll', 'bear roll', 'https://www.youtube.com/watch?v=CReJcJ-9O4E', ''),
  ('ee53cea9-2e9c-5885-b68a-27e793aa8c9a', '45f35ac4-c12a-5cdd-a923-3711be62b6b1', 'Beginner Plate Plyo', 'beginner plate plyo', 'https://www.youtube.com/watch?v=V7vJppYPCLI', ''),
  ('318d54b3-41ba-5a3e-aba3-d2d569da33d9', '7a5cd0ce-b1f7-5cbf-8228-86d37f5efe9d', 'Belt Squat - Squat Max Machine', 'belt squat - squat max machine', 'https://www.youtube.com/watch?v=n7r4k5h1_jc', ''),
  ('539c5925-43a2-5e40-a068-df4c94d61701', '817e82c0-5e89-54f5-8141-53b7cf25abf7', 'Bench from Isabelle', 'bench from isabelle', null, ''),
  ('5716873b-0b1f-52ae-982b-67184bee16aa', '1cf59dee-732c-5551-a97e-bd31bf02ff82', 'Bent Elbow Lateral Raise', 'bent elbow lateral raise', 'https://www.youtube.com/watch?v=21NdvM9pY9g', ''),
  ('5323f1b6-6f5e-5fca-ae2a-4ce27564b6a8', '9decf23f-9ef2-5b86-9928-a5ba2f147225', 'Bentover Single Leg Squat', 'bentover single leg squat', 'https://www.youtube.com/watch?v=v_Ve3cf7Vi0', ''),
  ('dd87423c-4f8e-525e-b233-cfda0317666a', 'db684c55-e192-5ad6-a55f-e80e682d69c2', 'BFR Goblet Squat', 'bfr goblet squat', 'https://www.youtube.com/watch?v=Qxd34qiz3mI', ''),
  ('9a5ce4e1-bcb9-51ab-a838-6fda881e9b73', 'f23cf886-a1f4-565a-968a-d66be4c6047d', 'BFR Leg Curl', 'bfr leg curl', 'https://www.youtube.com/watch?v=64vWiQRdgSc', ''),
  ('a5ae0fd5-d6a5-5616-bcfe-fecef30cf207', 'e4c1d986-794f-5f45-bcc3-cf17436e2cec', 'BFR Leg Extension', 'bfr leg extension', 'https://www.youtube.com/watch?v=rrd1KSCUOkA', 'Get some elastic straps or wraps, and wrap your thighs as high as you can get them on the hip towards the proximal gluteal fold. Be sure they''re at a perceived eight-tenths tightness -- pretty damn tight.'),
  ('eed15064-4305-51cd-a726-9c9cdf2a6e03', '29e67863-85ad-58a0-b66b-adc38b4f2f39', 'BFR Lying Leg Curls', 'bfr lying leg curls', 'https://www.youtube.com/watch?v=tHwqjReLjNI', ''),
  ('29015b0e-09b0-54f6-94b8-42ef5cc799d3', '9c6d0e31-e694-5cd8-a51b-e822409d0225', 'BGSS', 'bgss', 'https://www.youtube.com/watch?v=jkGHt1fNYCs', ''),
  ('903831c0-ddae-553e-ae3f-da371d0c2dfe', 'cee5235d-3968-51e9-ab49-c77379952edf', 'Bicep Pulse', 'bicep pulse', 'https://www.youtube.com/watch?v=IhrsrZmvvBY', ''),
  ('db1a4fee-8122-5422-a2d7-871a67797b7e', '7ef5e43b-4db1-5443-b1ef-328031275ccb', 'Block Deadbug', 'block deadbug', 'https://www.youtube.com/watch?v=6J0VtUtyYDo', ''),
  ('4b65cb92-ce96-58ce-b0e7-4d6e33032558', 'af953fa6-a91e-57ca-8469-5e02e66c8115', 'Boat Pose', 'boat pose', 'https://www.youtube.com/watch?v=8KsyQvwi85Q', ''),
  ('344e2658-ecd2-57dd-a441-a28c59db00ac', '29d62e54-af0b-5bde-8edc-2bf19edff2e0', 'Bodyweight Good Morning', 'bodyweight good morning', 'https://www.youtube.com/watch?v=5_kxfjJhB4I', ''),
  ('d9631757-7d6c-5cc0-83f9-58dd7d051415', '31259f7e-38ef-53f5-b41c-50ae91aa5d2e', 'Bodyweight Sumo Squat', 'bodyweight sumo squat', 'https://www.youtube.com/watch?v=9ZuXKqRbT9k', ''),
  ('1704357c-1f87-573c-aacd-28ecae007ab9', '51e66343-3846-5801-8421-edce7a0e4f36', 'Box Squat', 'box squat', 'https://www.youtube.com/watch?v=nBc_2Jyp3tM', ''),
  ('8feaea9f-6b2a-5ff0-9453-10b59b691274', '2b354c06-4cb5-5e6b-b859-1c7e4a8b6d3d', 'Brace', 'brace', 'https://www.youtube.com/watch?v=28wXfE5GEuc', ''),
  ('6387967f-79e6-5363-a49c-146e1d0028e3', '1d38dd69-3102-535f-953b-43dd5fad8d61', 'Brdige Dumbbell Press', 'brdige dumbbell press', 'https://www.youtube.com/watch?v=KQ02CWBXtkw', ''),
  ('efa1abb3-32f5-51b9-b17e-1f4dcaf6476f', 'cb541937-af66-53d0-92e3-5294e7fb2bff', 'Bridge with Leg Extension', 'bridge with leg extension', 'https://www.youtube.com/watch?v=jdpo0z1LbDM', ''),
  ('005dfe2a-0c8d-58fd-9105-31e9afffc44b', '2067b842-93e4-5082-a351-a43d7955117e', 'Bridged Machine Seated Hip Abduction', 'bridged machine seated hip abduction', 'https://www.youtube.com/watch?v=qdedVUZbXlE', ''),
  ('0558bf2f-efd4-562f-89a1-1c1379647c08', '5c65e99a-a33c-5cb5-bf80-98193dd70ebe', 'Broad Jump', 'broad jump', 'https://www.youtube.com/watch?v=96zJo3nlmHI', ''),
  ('6e0ec896-5c0f-55a6-8ca5-8eb5e88991e7', '7fc0f128-4d77-5524-87e7-955162fea1c5', 'Broad Jump Burpee Back Pedal', 'broad jump burpee back pedal', 'https://www.youtube.com/watch?v=A3lJtefsKOc', 'Start standing with your feet hip-width apart, core pulled in toward your spine.
With controlled force, throw your arms overhead and bend at your hips and knees to come into a shallow squat.
Swiftly bring your arms down, then thrust them up again and jump forward as far as you can so you land about four or five feet in front of your starting position. Land softly, bending your knees to absorb the impact and continuing to brace and engage your core.
Squat as deeply as you can, keeping your knees in line with your toes, and place your hands on the ground.
Kick your legs back so you land in a high plank position, shoulders over your wrists and body in a straight line.
Lower your body all the way to the ground, bending your elbows out to the side at a 45-degree angle and keeping your body in a straight line as you lower it.
Push through your hands to lift back up into a plank position.
Jump your feet forward, landing softly on either side of your hands to come into a low squat.
Stand upright and shuffle back to the starting position, using short, quick steps and keeping your hands out in front of you.
This counts as one rep. Do as many reps as you can in 30 seconds while maintaining proper form.'),
  ('8b63c851-97ee-59f3-a284-0753807a34ac', 'b0603d80-361e-5b73-adab-29a54b53e5f3', 'Broad Jump Burpee/Back Pedal', 'broad jump burpee/back pedal', 'https://www.youtube.com/watch?v=2kBS_P8tcVI', 'Broad Jump, complete your burpee with a pushup and back pedal to original position repeat for reps or time.'),
  ('c7497e2c-8134-5123-a0e0-2f63b082d7ac', '09a48486-9d10-53b5-b8d4-7f81127b4795', 'Burpee Pullup', 'burpee pullup', 'https://www.youtube.com/watch?v=jVzrLDIRqnE', ''),
  ('05dc8269-e45c-5889-a317-5b3a254e7f5b', '7e4fe439-759c-5c21-bac7-d8eefb6179a5', 'Burpee Pullup w/Knee Raise', 'burpee pullup w/knee raise', 'https://www.youtube.com/watch?v=ADdu4ncMzeA', ''),
  ('a7d239b9-7221-5b49-aa35-9873c9c380a1', '5c2a2aa9-7cfb-5d04-baa7-dc16f65682c1', 'Burpees', 'burpees', 'https://www.youtube.com/watch?v=jc7VDvFD-wM', ''),
  ('454ef653-83c4-5f9a-9038-bc94ffac0ff0', '1cd710bd-0f14-5e95-beef-8bf2adc4debb', 'BW RFE Split Squat', 'bw rfe split squat', 'https://www.youtube.com/watch?v=gu_SU5E5K9M', ''),
  ('8cf0b582-7ccb-5ac6-b075-75abf6c651f4', 'b2183f14-d6cb-5305-9753-fb8706c1ed6e', 'Cable Belt Squats', 'cable belt squats', 'https://www.youtube.com/watch?v=1HzbDxNAWrI', ''),
  ('8ef92475-f7bf-55c8-b3c4-9629b6707793', '1d864f03-7006-5a70-b937-79d53c687584', 'Cable ChaCha', 'cable chacha', 'https://www.youtube.com/watch?v=1t2QmKtYtBQ', ''),
  ('3097990c-5f79-572d-bf08-253da0cb685e', '9fdb500a-3534-5bea-a9c0-8d91a903a84d', 'Cable Chest Fly Corner Cable Machine', 'cable chest fly corner cable machine', 'https://www.youtube.com/watch?v=dvUwjPLTP8k', ''),
  ('42e48614-e1e5-5662-b3d6-6dafc23246be', '10344773-416c-5a26-a2c4-e3792f2160b8', 'Cable Chest Press', 'cable chest press', 'https://www.youtube.com/watch?v=VAtKKIl0v5Q', ''),
  ('8aa7b144-0d54-5d62-bf01-3fff03479137', 'f83c12e5-0ccb-58bd-bacb-d623c5f48c51', 'Cable Deadlift', 'cable deadlift', 'https://www.youtube.com/watch?v=AWYQbXMgNYw', ''),
  ('7607e63d-7da4-5d4e-b8fb-853a40d06da0', '28ff89c0-7153-52ad-b527-046846ace429', 'Cable Decline Chest Press', 'cable decline chest press', 'https://www.youtube.com/watch?v=lxHdVzwO98A', ''),
  ('0321ba05-3ce6-5ac9-9a55-fc1e7296b0a3', '8302f9b9-85fa-5d86-ae11-30ecbb6955eb', 'Cable Glute Kickback', 'cable glute kickback', 'https://www.youtube.com/watch?v=vTw6v_Rfows', ''),
  ('40485585-d942-5a25-8f51-71a4bf8676ef', '16394cb9-bf83-50fa-a533-dadb4090d4f6', 'Cable Kneeling Kickback', 'cable kneeling kickback', 'https://www.youtube.com/watch?v=ctaMoE_h2dU', ''),
  ('432b8f7d-c9d4-596e-8e35-6808c1a77fbd', 'e0d221c2-ba0a-55f2-878f-494fac6bba4f', 'Cable Leg Abduction', 'cable leg abduction', 'https://www.youtube.com/watch?v=vSqhrbzZb7A', 'https://youtu.be/vSqhrbzZb7A'),
  ('decdbeb7-c8b5-5aa5-96a9-294cfe632354', 'ed62ab28-194d-5a46-83d4-1598b996b1eb', 'Cable Leg Adduction', 'cable leg adduction', 'https://www.youtube.com/watch?v=cZICrFnMBq0', ''),
  ('b99e519d-01fb-5abb-99ec-d05d3fbb50ac', '3b0ac732-4834-53f1-8a58-9089c40defd7', 'Cable Lying Leg Curl', 'cable lying leg curl', 'https://www.youtube.com/watch?v=InlskQoPgzM', ''),
  ('799a2959-440d-50f3-97a6-35ef2b3dcedc', 'adfc2268-f6b0-5e6a-b12c-af7caf33b468', 'Cable Quad Kick', 'cable quad kick', 'https://www.youtube.com/watch?v=ka-UhjtQ3YI', ''),
  ('3244ba4e-04ee-5c87-9970-a7f0a7d9ee8a', '1dceb70f-065d-5bfb-bf87-83b974e7f54f', 'Cable Reaching Lunge', 'cable reaching lunge', 'https://www.youtube.com/watch?v=CxUgVewcluE', ''),
  ('62ba5617-53da-5ab9-b84a-f8cc0f148c05', 'c4b9e3fe-2672-5fbe-8a84-8f703384c0a0', 'Cable Spanish squat', 'cable spanish squat', 'https://www.youtube.com/watch?v=FH5bIN59Jr4', 'put a straight bar behind your knees, add resistance by choosing a moderate weight  and step back until you have resistance on the cable. squat down breaking 90 keeping a stable foot driving up through your quads.'),
  ('b85c8ad3-207b-51c0-9555-e90ae0dda285', '25b5dca8-ee4c-5ccf-a179-afd9c3f52603', 'Cable Standing Hip Abductions', 'cable standing hip abductions', 'https://www.youtube.com/watch?v=2Gc7AJMfybw', ''),
  ('4912616b-add6-541e-a98c-2aac0b302edd', '117bf81f-25fa-5f7f-af60-70d11df2528a', 'Calf Raise Iso', 'calf raise iso', 'https://www.youtube.com/watch?v=EG4PljnT_Y8', ''),
  ('8dd535a1-90a4-543f-baab-4871226a1055', '19f9b176-4ba1-558c-923c-2047d538f779', 'Calf Release', 'calf release', 'https://www.youtube.com/watch?v=_nwCvRcASlk', ''),
  ('7ead749d-468d-5d8e-9c10-a317344c9f3a', '93f218ac-979f-56d9-ac56-efa48cc2eb55', 'Cardio', 'cardio', null, 'Any kind of cardio'),
  ('6618daec-5070-5248-9b3e-ed2ce8d32037', '7d3004c0-4b65-5e5a-abaa-fb8ec9869b1e', 'cardio interval', 'cardio interval', null, '8 rounds 30 seconds on 10 seconds off.'),
  ('07f29a6f-ea6e-5d1f-b141-cc0e5036e4b1', '3320d19d-6597-5f45-b3c5-614ce6a84d8e', 'Chair Pose', 'chair pose', 'https://www.youtube.com/watch?v=zasDqNJp_UU', ''),
  ('13962bd7-9902-5d68-92d9-ecbdcf68772e', '262eb7fd-de91-5604-8c48-14f8e6fc8de2', 'Chest Muscle Release', 'chest muscle release', 'https://www.youtube.com/watch?v=NhdcEs60No4', ''),
  ('e6f6689a-b284-597e-81e5-93439233b563', '6a4a57f8-92bb-5aa8-96f9-2dd33b16eb69', 'Chest Stretch', 'chest stretch', 'https://www.youtube.com/watch?v=yCEY0Hv-xos', ''),
  ('0b27e799-387b-5466-8931-eb69edf96101', '80661cd5-0939-5990-a6d0-5e6109a6187c', 'Chest Supported Ys', 'chest supported ys', 'https://www.youtube.com/watch?v=rSSwx9HS1kQ', ''),
  ('966046e9-fb71-5ba6-8fce-450911980400', '88a7d3d6-bf67-575f-8019-e12cde4627b2', 'Child''s Pose', 'child''s pose', 'https://www.youtube.com/watch?v=eqVMAPM00DM', ''),
  ('65badb62-c31e-5ea1-9343-8609c99186f1', '13cd37ac-332f-5126-ba93-3b06e3bac167', 'Clamshell on Wall', 'clamshell on wall', 'https://www.youtube.com/watch?v=miZ1qwQYTPs', ''),
  ('abd0b0cb-359b-550a-b10c-d8b0cd29654d', '71d7dcee-427a-5600-899d-ad28faf6be38', 'Class at APF', 'class at apf', null, ''),
  ('1f0ba1d6-538f-54ae-8e84-0514bcafdc99', '7b4e3061-6b9e-576d-99a1-c8486671ebf4', 'Close Grip Larsen Press', 'close grip larsen press', 'https://www.youtube.com/watch?v=pVwOaw1Vm3w', ''),
  ('d439a30c-c9eb-5a97-bbec-411023dedafd', 'a39e4157-fba7-5a00-8bc4-ad3a9480380c', 'Close Grip Plate Press', 'close grip plate press', 'https://www.youtube.com/watch?v=1DK6qYRFurw', ''),
  ('4b6b60b8-efe0-5dc4-ab38-94ea7f80f8f0', '4eac2479-d68f-53ae-bcd9-93dea38d4363', 'Cluster Deadlifts', 'cluster deadlifts', 'https://www.youtube.com/watch?v=HLpEnkVwHZ0', 'Warm up then perform 5 reps with 70% of your 1RM every minute on the minute for 5 minutes.'),
  ('2735496a-00ae-5b3d-9f42-14119f30e8c8', '44e74115-595a-5163-974d-cd92ae5187b2', 'Commandos', 'commandos', 'https://www.youtube.com/watch?v=hjWcFYloJhA', 'Get into plank position on Hands slowly move to elbows and back to hands. Repeat for time or reps.'),
  ('fd1c96c7-35f8-571e-b019-5d936ec86c7c', 'f29ac954-b5ab-5ebd-8bf8-03a5035b0e0a', 'Connection Breath', 'connection breath', 'https://www.youtube.com/watch?v=mM0AsGmm_NA', 'Start with laying on the floor, and work up to standing as you work through this entire program. 

Only progress as you are able! This is about quality over progression.'),
  ('f18bef6d-73d3-512e-93b7-d9aabc333db7', 'da229401-b54b-5170-b53a-988460bd4862', 'Copenhagen Plank', 'copenhagen plank', 'https://www.youtube.com/watch?v=6gIj3xvF_dM', ''),
  ('62ed6858-bb28-5646-b4f4-dd47e7b86a02', '69cb5c6b-2746-54bd-a384-70bcb0c14451', 'Copenhagen Plank with Flexion', 'copenhagen plank with flexion', 'https://www.youtube.com/watch?v=fviXce9ngZQ', ''),
  ('781e525e-ff90-5a55-b88c-fe822719b032', '51f59a33-2315-583a-aa85-642957585b89', 'Counter Stretch', 'counter stretch', 'https://video.trainerize.com/videos/23981917/76dc47c5-8e87-4d71-ae56-3ceee5395226/HD.mp4', 'Stand facing a table or counter that is about waist high
The table/counter can be lower than your waist if you are more advanced, higher if you are just starting.
Keep your feet pointed straight and place your hands on the table/counter you are facing.
Walk your feet back so that your weight is in your toes.
Keep the hips, knees and feet in alignment.
Kick your buttocks/hips back to place an arch in your lower back.
Keep your elbows locked out and tighten your quads.
Hold as directed on your menu.
Fun Facts
Most of our everyday movements, such as driving and typing, do not require us to extend our arms straight. This E-cise will keep you functional by introducing and maintaining movements that are not typical in your daily life.'),
  ('d7e57e8c-4549-578a-977f-f3fab2439d18', '98817d53-0e34-506c-8d82-b35bb073fc02', 'Criss Cross Jacks', 'criss cross jacks', 'https://www.youtube.com/watch?v=9Q4Nu8iMDBU', ''),
  ('65030f49-de9f-5327-8868-559feaa625a0', '5e9aa611-14f4-58ee-8995-03b54cbd6372', 'Cross Cable Rear Delt Fly', 'cross cable rear delt fly', 'https://www.youtube.com/watch?v=jAnkS4u8mN0', ''),
  ('c3681e14-7174-5eaf-be0e-4913d499e9ea', '41a616e9-6d84-5867-900c-9a4c161eacdb', 'Cross Cable RearDelt Fly', 'cross cable reardelt fly', 'https://www.youtube.com/watch?v=i6XZww83NdI', ''),
  ('36cfcb03-3428-5b18-a7d4-22acfba50c77', 'c7755708-227d-535c-9a92-1eb521f501c6', 'Cross Cable Tricep Extension', 'cross cable tricep extension', 'https://www.youtube.com/watch?v=uID8NFK1p5Y', ''),
  ('b0d3e72c-efe1-5b49-b6cc-e433847f5e0d', '731f9ca1-97dc-558f-9fca-7734f23e9a5c', 'Cross Jab', 'cross jab', 'https://www.youtube.com/watch?v=qci8uY03x6U', ''),
  ('e78e9aa2-c05c-58a4-a089-7c921039ad1c', '9ed453f3-eba3-509d-af24-59e261164b3a', 'Crossbody Hammer Curl', 'crossbody hammer curl', 'https://www.youtube.com/watch?v=2DwUkOssNYM', ''),
  ('86f3e763-1b57-5dc5-babb-b5bface326b8', 'cc69bc23-cdf2-595d-8b49-7e8753a28329', 'Curtsey Lunge', 'curtsey lunge', 'https://www.youtube.com/watch?v=wzHjHs6jlIA', ''),
  ('d8506a04-ad6c-5627-87e7-868122cbb4cb', '5f5e699c-7638-5e08-b336-3c0eada8dbbd', 'D1 and D2 Pattern', 'd1 and d2 pattern', 'https://www.youtube.com/watch?v=hCN2of0h1Go', ''),
  ('b491cd1d-172c-5eaf-9a4f-53223194525f', '6f005f4f-037e-5d38-bbe9-601e69c25990', 'DB Bicep Curl to Press', 'db bicep curl to press', 'https://www.youtube.com/watch?v=zdQOmPMGjOY', ''),
  ('24fd7e66-7406-5e5c-bfbd-ca46a75fdc62', '798283eb-3973-5cf4-819e-7cfcf83c9baa', 'DB Chest Fly Low to High (Offerup)', 'db chest fly low to high (offerup)', 'https://www.youtube.com/watch?v=6fzv84MSUkI', ''),
  ('6dc8ec9d-2257-591e-b759-a2f79dac4773', 'a685be82-ab3c-56f3-ae68-72a889756405', 'DB Chest Press', 'db chest press', 'https://www.youtube.com/watch?v=X3YrlBmjWrY', ''),
  ('72785c3a-f3a5-5ee3-b154-e9443c64d027', '1cf5e195-eee9-5ac3-8ba8-092110292636', 'DB Close Grip Larsen Press', 'db close grip larsen press', 'https://www.youtube.com/watch?v=JE1B7BTEtCs', ''),
  ('0b8f9587-8758-5ce2-afd0-b5242143e2b8', 'e27f1c9e-8822-562b-8e72-594501dbf953', 'DB Deficit Reverse Lunge', 'db deficit reverse lunge', 'https://www.youtube.com/watch?v=pBbVE-kh2SM', ''),
  ('01d61eb6-a66a-55cf-8759-01745415cc37', '047cf7a2-a522-5e36-b884-e4b4795f8a45', 'DB External Shoulder Rotation', 'db external shoulder rotation', 'https://www.youtube.com/watch?v=gOwur9N0cM0', ''),
  ('a476cba5-1fcb-5f2b-83d2-350dfcf48056', '107e3db2-42d5-5472-936a-f02add21cc7d', 'DB Farmer''s Carry', 'db farmer''s carry', 'https://www.youtube.com/watch?v=p5MNNosenJc', ''),
  ('865ce54a-ea52-5c4c-9d7f-7ad52cc2f59a', '7308441f-41e2-5511-b863-177e516bdc92', 'DB Floor Chest Fly', 'db floor chest fly', 'https://www.youtube.com/watch?v=JMoQWdn5Efg', ''),
  ('bd4c8be1-2a42-5ef5-86b1-214fc41b891b', '090238c3-4da5-5424-819f-70bb7aa033a7', 'DB Floor Press', 'db floor press', 'https://www.youtube.com/watch?v=lNdi7VEf2Ew', ''),
  ('b544d9f4-c84a-5b33-a68a-563979e8e1c6', '89a41f7b-4a94-5eec-af3a-075b45ee62c3', 'DB Floor Pullover', 'db floor pullover', 'https://www.youtube.com/watch?v=qALakTR1nRI', ''),
  ('f15e6389-e750-51ab-9b38-371038b6a6b3', 'e5223085-a3ec-577c-a1fc-5366bb98aaeb', 'DB Incline Chest Fly on Stability Ball', 'db incline chest fly on stability ball', 'https://www.youtube.com/watch?v=17AZmMN6kIA', ''),
  ('f8f8d2fa-df46-5dc7-a181-a0f755a650d3', 'e5476742-f460-51ee-be75-f37f6e2a5393', 'DB Incline Chest Press on Stability Ball', 'db incline chest press on stability ball', 'https://www.youtube.com/watch?v=aRYxYAsVn5s', ''),
  ('9d8e0fb4-456d-5a69-8551-637b138c2274', 'e35a2a5c-7917-5906-bcb9-beab878533ec', 'DB Iron Cross', 'db iron cross', 'https://www.youtube.com/watch?v=55rNiiNHBDI', ''),
  ('bf261caa-0b2a-5fcf-a7b8-eaaaa44b8953', '51945754-bb21-5ef6-99e7-3aa0a36be56a', 'DB Lunge Pulse', 'db lunge pulse', 'https://www.youtube.com/watch?v=PACJO7SeeZA', ''),
  ('2082f15d-5e3e-58f5-b334-18c2bfacaf8b', '088d75f2-5d1e-58e2-b1f2-09065c11f49d', 'DB RDL', 'db rdl', 'https://www.youtube.com/watch?v=s31krbjFq1Q', ''),
  ('27981bc8-940a-54aa-9bcb-d1a4d7cb9983', '1dd01ec3-5795-54c3-91f1-40afa29a472e', 'DB Rear Delt Fly', 'db rear delt fly', 'https://www.youtube.com/watch?v=Iq9Q7V3AO_s', ''),
  ('dac73f97-658c-5a4a-b824-75ba93ebd7ec', 'bcf37b4c-8bcd-59cf-9e20-1ce6b7ac8028', 'DB Romanian Deadlift', 'db romanian deadlift', 'https://www.youtube.com/watch?v=CT8GplBCdEE', ''),
  ('97cf1a10-0b4c-51a0-abf3-35c68d835a2f', '57b39b9a-853b-56db-ab1e-554b5ff34c77', 'DB Seated Leg Extension', 'db seated leg extension', 'https://www.youtube.com/watch?v=1iEQ6BuTjz0', ''),
  ('a406487f-7898-568a-888b-fc3064504dac', '86d1a510-0ca8-57fd-beba-1f2aaa2ba6db', 'DB Wide Stance Romanian Deadlift', 'db wide stance romanian deadlift', 'https://www.youtube.com/watch?v=rioP74Q-fzE', ''),
  ('5f6ee62f-27d1-5220-96cc-b98dedbe974e', '95b134e6-6291-57f7-a40c-bad8062326c0', 'Dead Hang', 'dead hang', 'https://www.youtube.com/watch?v=3CEmHJXbNpc', ''),
  ('5ba23ff8-a4df-51ce-9c80-d15e85c08aee', '5ea939df-1363-5386-9bb4-7ef0d9df22f9', 'Dead Landmine', 'dead landmine', 'https://www.youtube.com/watch?v=YHhGNIj1Kck', ''),
  ('eb08d6ee-0980-5863-a3f1-272502aa1a4f', '744d9ef8-0f51-5a47-ad1b-c56e0184df54', 'Deadbug', 'deadbug', 'https://www.youtube.com/watch?v=g_BYB0R-4Ws', 'The dead bug exercise involves lying face up on your mat with your arms in the air above your torso and your legs in the air with your knees bent at 90-degree angles. Then, you lower opposite arm and leg toward the floor in a slow and controlled fashion. Return to center and then repeat on the other side.'),
  ('94fab573-ca88-5bcc-aaf1-c6689b72d431', 'e439d27e-b3e0-59db-887c-713d1db1de65', 'Deadstop SL Foot Elevated Hip Thrust', 'deadstop sl foot elevated hip thrust', 'https://www.youtube.com/watch?v=C1oIu4DH3JA', ''),
  ('c8fe123a-0e9d-5891-bf99-a5b5561925e4', '1b664509-fda1-5e47-ab9c-fb01546e1c8f', 'Decline Chest Fly', 'decline chest fly', 'https://www.youtube.com/watch?v=IMALXhhHRKM', ''),
  ('304b968f-b9e3-55fb-a388-6589c81788e9', 'f21f3d81-12a2-5db4-9f64-6f6a6e797072', 'Decline Crunch', 'decline crunch', 'https://www.youtube.com/watch?v=FRzQXeN1hro', ''),
  ('4cb863f9-e929-532c-9a97-40b6a0e4b1cd', 'ba64ed27-b3e3-50c0-975c-abbab3fc322a', 'Decline Pushup', 'decline pushup', 'https://www.youtube.com/watch?v=QBlYp-EwHlo', ''),
  ('f02794f4-76d7-5721-88bf-fe52f43bdb66', 'e7751be7-5c5a-5212-a1a5-920cb3b11541', 'Deficit Curtsey Lunge', 'deficit curtsey lunge', 'https://www.youtube.com/watch?v=hXAZWTsfYe4', ''),
  ('63a6f289-99a0-5af9-9afa-ea001082c636', '433a57ed-2ee2-5a07-b6f9-b38b2e7dc42a', 'Deficit Deadlift', 'deficit deadlift', 'https://www.youtube.com/watch?v=CpWsUsqBtN8', 'https://youtu.be/hnuPZZfeRzs'),
  ('5599eefe-1120-5a5b-b492-1099b1a9e364', '0cdb1644-1672-576e-9828-d0c184aeba47', 'Deficit Pushup', 'deficit pushup', 'https://www.youtube.com/watch?v=5yySze8P2DM', ''),
  ('635872a6-11b9-597d-b04e-d2ace51fef76', 'f46720b7-4baf-5320-bbdf-81276da4d2bd', 'Delt Abduction Row', 'delt abduction row', 'https://www.youtube.com/watch?v=u51gHZS-TSs', ''),
  ('ecf5c361-47e3-5744-88a0-e44d36d207e1', '9b9c23dd-9ce4-5d66-aae2-991d6821ead5', 'Depth Drop', 'depth drop', 'https://www.youtube.com/watch?v=AzPJZHOmGEg', ''),
  ('c9e82e89-6f5e-5fa7-9de1-6436a10fc422', '3bd7691f-f6e6-5fd8-86ab-7f3f04f91fdc', 'Donkey Kick', 'donkey kick', 'https://www.youtube.com/watch?v=Im5nE3J558k', ''),
  ('2da715e0-33bd-5863-a55e-08d3c6e6ca9b', '0f685300-34ac-5eb7-80fa-0ece3f35c5ea', 'Donkey Kick on Powertec', 'donkey kick on powertec', null, ''),
  ('5aeab7b9-968e-5eb3-8b01-80e422bf6fcd', '61fa9469-1dac-5170-ae14-1423440405f4', 'Doorway Chest Stretch', 'doorway chest stretch', 'https://www.youtube.com/watch?v=rT7rgXQtDcI', ''),
  ('0d48693f-45bc-5326-8ffa-9fe9fa417bdd', '8014e8f2-2291-5d45-a128-46b467f1c5b9', 'Double Banded Hip Thrust', 'double banded hip thrust', 'https://www.youtube.com/watch?v=khWKd47oeaY', ''),
  ('80b68c55-6c4b-505a-90de-34742651d9e0', '1eef9ebb-ce05-5fba-962a-514f7c51ee5b', 'Downdog Toe Taps', 'downdog toe taps', 'https://www.youtube.com/watch?v=EoKTIw0wFA8', ''),
  ('b28b4434-0577-5efb-b4b5-da6442b2b285', '9cb5c7b9-ad1b-5e20-98ca-d30754701916', 'Drink Water', 'drink water', null, 'Drink half your body weight in ounces of water'),
  ('96b729c5-83d6-5104-ba3a-5f5282d33372', '96802d94-b233-5aa4-971a-6cea8bedceb8', 'Dual Tricep Kickback', 'dual tricep kickback', 'https://www.youtube.com/watch?v=TjShxRa7VjA', ''),
  ('0876a43c-67cd-5793-aea1-4d480ea6f8f3', '7933ba51-a920-58a6-9d39-840f31eae7a6', 'Dumbbell 6 Way Raise (Shoulders)', 'dumbbell 6 way raise (shoulders)', 'https://www.youtube.com/watch?v=vh-M77EnfPw', ''),
  ('a6366d00-557a-53c9-b6aa-2c30bf74dbab', '75c73c9e-fe10-545d-8995-c67ec5014bb0', 'Dumbbell Bench Hamstring Curl', 'dumbbell bench hamstring curl', 'https://www.youtube.com/watch?v=zO1YDcpUIe8', ''),
  ('2b7b8337-1e57-54f6-8f3a-53c6511dc279', '6c67dd2a-4e7a-585a-959a-d547952b01a3', 'Dumbbell Bentover Row', 'dumbbell bentover row', 'https://www.youtube.com/watch?v=ZXpZu_fmheU', ''),
  ('766a7945-18fb-5a43-9fbf-af67f2bd5c07', '4b8d8a5f-149f-5584-8720-0d21d3fd76ba', 'Dumbbell Box Squat', 'dumbbell box squat', 'https://www.youtube.com/watch?v=wAHTlekssYM', ''),
  ('a73f8967-0cba-5001-bf86-d2a55becc208', 'a6d6fba2-e5eb-5cb1-bdb9-d6c52754fbad', 'Dumbbell Close Grip Press', 'dumbbell close grip press', 'https://www.youtube.com/watch?v=U0nVKVnTbEA', ''),
  ('b0037062-080f-5ef5-9cd1-e5f4863a3cb3', '9e324f98-af7f-5dec-8352-3eb9f17548f1', 'Dumbbell Donkey Kick', 'dumbbell donkey kick', 'https://www.youtube.com/watch?v=a8SIoaboIts', ''),
  ('383340ac-abec-515c-9163-cf08c1689f58', '69df44ad-696d-5924-a1d0-a659f984ac6d', 'Dumbbell Glute Blaster', 'dumbbell glute blaster', 'https://www.youtube.com/watch?v=pd3KyzQS5nc', ''),
  ('2d8edff7-ecb6-5dcc-9800-bc736d2b87bb', '2fa6a9aa-377f-580b-8958-3cfbed502b99', 'Dumbbell Lateral Lunge', 'dumbbell lateral lunge', 'https://www.youtube.com/watch?v=eV9F6LrlWhA', ''),
  ('7b26df32-ab0c-5f72-9433-ce249da1a6be', '391fda78-8074-52fe-9fa1-6cd5c6a3b533', 'Dumbbell Lying Leg Curl', 'dumbbell lying leg curl', 'https://www.youtube.com/watch?v=ZHlBSI6JPsA', ''),
  ('a4a851ec-f76f-5595-861f-cb3cf5c4c6f1', '3238feca-96ed-5d49-9f27-f0222eaf3ddb', 'Dumbbell Skull Crusher', 'dumbbell skull crusher', 'https://www.youtube.com/watch?v=Pbyq77I6RRM', ''),
  ('2eab018b-ae69-55b7-b447-e871ee839232', '51258c56-7ce3-59fe-92de-1452d87178a9', 'Dumbbell Squat Row', 'dumbbell squat row', 'https://www.youtube.com/watch?v=M8iTf_SSPQE', ''),
  ('db350018-1fcc-5dba-a4b6-d6986d4ee7a9', 'bfd806ae-1d7c-509f-9ccf-9c2708023c51', 'Dumbbell Swing', 'dumbbell swing', 'https://www.youtube.com/watch?v=cfYt7Q21w_0', ''),
  ('c8e56f6d-8295-53b6-9396-7ed859c62b7d', 'c2a359e2-20e2-5a2d-9542-a6c3ee0c011a', 'Dumbbell T-Plank', 'dumbbell t-plank', 'https://www.youtube.com/watch?v=Zh_xPGIRuqI', ''),
  ('a1d6986f-d20f-5e24-9224-f4cbc40ec698', 'fac43b81-80b3-5bc3-87bd-7ea9b06f8a4f', 'Dynamic Blackburn', 'dynamic blackburn', 'https://www.youtube.com/watch?v=5OS-rT4hiW4', ''),
  ('5bd47143-a588-5df5-96e0-eae9116094d9', 'd09642b0-0381-5454-90ac-9fee8db22ad3', 'Eagle Pose', 'eagle pose', 'https://www.youtube.com/watch?v=pnRyfB071ro', ''),
  ('1bfc2ff8-56b4-589d-b15c-a8d17e9d7c98', 'cadbd937-0039-593c-be6d-02ee44dd3467', 'Eat only organic / free range or grass-fed sourced meat', 'eat only organic / free range or grass-fed sourced meat', null, ''),
  ('91bfce91-0fec-5b77-b703-8b89682db797', 'b1a5d15f-5fe0-5030-9817-039eec9a1875', 'Eccentric Pullup', 'eccentric pullup', 'https://www.youtube.com/watch?v=MuqlS-7JLcA', ''),
  ('dfe253e6-eec9-5c83-a23e-ca88d26d251f', 'b4c598b6-2754-5e00-b16e-74a7c4e9e0c1', 'Eccentric Push Press', 'eccentric push press', 'https://www.youtube.com/watch?v=XzrQfT_gewM', ''),
  ('e8386d2e-30e1-5c63-9948-dc65f30d738a', '79039b17-2fc3-5d76-845a-5984b036800c', 'Eccentric Romanian Deadlift', 'eccentric romanian deadlift', 'https://www.youtube.com/watch?v=vl1vCHkqmRE', ''),
  ('a825f581-bd4a-5afd-ae9d-6e9c967e71c6', '849eac52-93c2-5746-9ea5-c1eafc46317b', 'Elbow Plank Reach', 'elbow plank reach', 'https://www.youtube.com/watch?v=Pc-ylOVKc-E', ''),
  ('0701b7fa-bb74-5c9e-a8b6-2369539b0fd0', 'b7c5bff1-837e-509a-a746-7cadf08b9d18', 'Elevated Frog Pump', 'elevated frog pump', 'https://www.youtube.com/watch?v=Nr4sZ6cXC5A', ''),
  ('b5964456-ca62-5a25-8fab-f669e3ccf04d', '4e54eb04-d798-59d5-8163-99cc0d3e579d', 'Elevated Hamstring Curl', 'elevated hamstring curl', 'https://www.youtube.com/watch?v=4FoRVqqVU6g', ''),
  ('76e635a0-24c4-518c-b907-f39282e997ee', '2aa7c6b0-513c-5070-8788-9a08a0d5c8ec', 'Elevated Push Up', 'elevated push up', 'https://www.youtube.com/watch?v=5jOxS9nA0VU', ''),
  ('f274b892-d107-50d9-8d30-2fc6a1a64886', 'f08e0bf4-92a7-503e-b8ed-9e2def1e4aba', 'Elevated Toe Goblet Squat', 'elevated toe goblet squat', 'https://www.youtube.com/watch?v=7tI9EwN9YA4', ''),
  ('a675c37b-f32f-5e43-b82a-dc3223b20591', 'cf94968a-9cd8-5167-8bdd-5b0af0ada601', 'Eliminate Acid Addictions', 'eliminate acid addictions', null, ''),
  ('78a72ba3-9822-5711-9381-50d09b3e9f0e', 'f6dec23f-0df1-5510-9890-155df824a2a2', 'Eliminate or Reduce Dairy Products', 'eliminate or reduce dairy products', null, ''),
  ('eea97f8a-cd8f-56f4-ba7c-e97aec9fc6c7', '28cc623d-6223-579b-ac9f-e35d6ea30bbe', 'Eliminate Processed Fats and Sugars', 'eliminate processed fats and sugars', null, ''),
  ('05ad558c-bf21-57ed-ac81-a1b1022b6950', '973aa56c-0a8e-5a8b-92a2-7e4fe2327b54', 'enhanced eccentric barbell single leg hip thrust', 'enhanced eccentric barbell single leg hip thrust', 'https://www.youtube.com/watch?v=ipqUCmCCZU0', ''),
  ('3e2a1aa5-49c0-5821-aa81-76b8ae3c56c5', 'b0a27692-1756-55bc-8c75-0f1224592a2d', 'Extra Range Side Lying Glute Raise', 'extra range side lying glute raise', 'https://www.youtube.com/watch?v=kfbS8bJmnN0', ''),
  ('ef0486ef-50f8-50f7-a937-87d4c928d31e', '467ea3d9-9865-5efb-aedf-36755270ba1a', 'Fat Grip Dead Hang', 'fat grip dead hang', 'https://www.youtube.com/watch?v=RiiIcookNl4', ''),
  ('f336d7d3-4ed9-5635-b9c1-e667434a24d7', '55b2098d-0149-53ab-afe4-c6e2d5a3109e', 'Fatty Acids', 'fatty acids', null, 'Do at least one or both of the following

1. Supplement your deit with Essential Fatty Acids (I use IsaOmega https://apersonalfit.isagenix.com/products/vitality-well-being/individual/isaomega)

2. Consume foods that contain unprocessed fats in their natural state: avocado, almonds, hazelnuts, pumpkin and sunflower seeds, and oils such as flaxseed, olive, avocado and fish oil.'),
  ('df89b779-add7-578e-aac9-35780f403506', 'b5160969-7309-5143-b59c-80962a3635af', 'Feet Elevated Glute Bridge', 'feet elevated glute bridge', 'https://www.youtube.com/watch?v=eSSloIyhHUw', ''),
  ('9865ed4f-d82b-5f6e-80dc-c42a8a071ac3', '4b8e9748-e41e-5e71-ad49-03356cbc10a3', 'Feet Elevated Hamstring Thrust', 'feet elevated hamstring thrust', 'https://www.youtube.com/watch?v=SQrT4qvXCiY', ''),
  ('0b44bde4-8483-542c-b0fa-8f0091b2a3a4', '48084e0a-c3a8-5b1f-b48a-b5afa3cde970', 'Feet Elevated KB Sumo Deadlift', 'feet elevated kb sumo deadlift', 'https://www.youtube.com/watch?v=MjSSaY3qvh0', ''),
  ('e3371349-bd21-5823-ad4f-a9152d76f751', '1c82420b-5d81-5ef1-8110-e04999b30f89', 'Femeral Nerve Flossing', 'femeral nerve flossing', 'https://www.youtube.com/watch?v=GC4QSYDSbJQ', ''),
  ('7a998ec1-bd85-52a7-b230-345970346e70', '9dedc0f0-6d6c-555d-89e0-5957f63dd37a', 'Fibularis Release', 'fibularis release', 'https://www.youtube.com/watch?v=N678duSW1os', ''),
  ('27241078-01ae-5614-976a-24d1db25cab3', '58ea3cf0-7650-5bc7-8e7a-db0a6cb5aa9d', 'figure 4 stretch', 'figure 4 stretch', null, ''),
  ('97bc5f2b-15a0-51c6-a3ec-352f78d38bf0', '124989d6-64b8-531a-aeee-55f5678f3b15', 'Fire Hydrant w/Side Kick', 'fire hydrant w/side kick', 'https://www.youtube.com/watch?v=j9hn6imyzbk', ''),
  ('f8a2e39b-7666-56b8-b36c-cb77b9ca841b', 'c4d8150f-4883-518c-8eb9-e80734032fe7', 'Flexed Arm Hang', 'flexed arm hang', 'https://www.youtube.com/watch?v=Zm-APBpMawA', ''),
  ('4f4a1d89-9421-5cc0-af0a-2796af3c9358', '06683e55-d303-52d5-96d6-79fbe7e33d3b', 'Floor Block', 'floor block', 'https://www.youtube.com/watch?v=Vlr8WXHnUjU', 'Lie on your stomach with your forehead and nose flat on the floor
The tops of your feet should be on the floor, with your big toes touching and your heels dropped out to the sides
Place your forearms on 6 inch blocks directly above your shoulders
If 6 inches is too high you can start with 2 inch blocks and work up to 6 inches
Lock your elbows and point your thumbs to the ceiling. Curl your fingers into the golfer''s grip position
Golfer''s Grip; As seen on the model, curl your fingers to your 1st knuckle so that your entire palm is open
Rotate your thumbs away from each other with the movement coming from your shoulders
Hold this position as directed on your menu or until you feel your upper back relax
For the second position keep your arms on the blocks and slide the blocks out to a 45 degree angle, rotate your shoulders outward and hold as directed.
For the last position slide your arms and blocks out to a 90 degree angle, rotate your shoulders outward and hold as directed.

Do each position once for 1 minute unless otherwise noted.
Fun Facts
This exercise repositions the shoulder blade in relationship to the pelvis and lumbar spine.'),
  ('40388a29-5940-5013-bda6-a6677997e249', 'b57887b1-5298-562e-9235-26a605de42ec', 'Floor Press w/Floor Wiper', 'floor press w/floor wiper', 'https://www.youtube.com/watch?v=0QIh4IA-VqM', ''),
  ('5847fa42-98e1-570f-8aab-48693318b633', 'fafa5652-eaff-5b45-8553-0c3c89133413', 'Floor Tricep Pressup', 'floor tricep pressup', 'https://www.youtube.com/watch?v=LbtEWAoMVbk', ''),
  ('84bc5413-9bed-5392-bde7-6b4dabd1b520', '76ffb820-1dae-55ee-a5ba-533b611d9a10', 'Foam Roll Glutes', 'foam roll glutes', 'https://www.youtube.com/watch?v=4Ch8iu7Y4HQ', ''),
  ('a4beabbb-b767-55e2-9080-25dcdfb903ed', 'cf4a05a0-7e5a-5712-b406-1588d31d0c2b', 'Foam Roll Wall Squat', 'foam roll wall squat', 'https://www.youtube.com/watch?v=bkXG75WqmtA', ''),
  ('4d2cfbf4-bb4d-5f7f-8549-5aef4c86958a', 'f36c7582-700d-5cfe-9e21-9d50c2a9abe6', 'Foam Roller Bridge', 'foam roller bridge', 'https://www.youtube.com/watch?v=X2gSmuaPfOs', ''),
  ('02457f25-9974-5d7d-8e20-85cd53376716', 'b11d303f-ac31-55b7-ab95-b62ab1994fa2', 'Foam Roller Hip Flexor Stretch', 'foam roller hip flexor stretch', 'https://www.youtube.com/watch?v=rqq6D1v_Mcs', ''),
  ('33354b18-f2ca-5bc1-a18f-2aab657bd707', 'b63d5722-5dff-5123-90dd-bcc96f1b48d6', 'Foam Roller Hip Opener', 'foam roller hip opener', null, 'Place foam roller right above glutes and lay on foam roller, body completely sprawled out and let hips open.'),
  ('8f246a0d-2974-5c66-af81-5adc1300b97b', '86841da4-c716-52fb-8295-ea9ad3a38651', 'Foam Roller Hip Roll', 'foam roller hip roll', null, ''),
  ('a7bc6870-582c-5d06-99ea-d8a4853ccdb9', '832d8313-5b30-51e9-93d8-105048f00143', 'Foam Roller RDL', 'foam roller rdl', 'https://www.youtube.com/watch?v=wqJ7N0DBBnE', ''),
  ('494e4d9a-a845-51f8-8d70-6b0b6ec3e1ac', 'c9ef931d-5b78-5d89-a370-6b828b5584fd', 'Foam Roller Step Over', 'foam roller step over', 'https://www.youtube.com/watch?v=v2DXmqkFbbM', ''),
  ('59b8ed43-6b69-5021-891c-61f521bbb500', 'f069ebe6-1923-5208-80d0-61c65a298fb6', 'Forward Hop with Back Pedal', 'forward hop with back pedal', 'https://www.youtube.com/watch?v=a5GRhN7kH6U', ''),
  ('81f31fb8-5a15-56fe-a2ca-1775b0d2cb43', '3d16ba7f-92a9-5498-91db-a7c6d30365a9', 'Forward Plank Walk', 'forward plank walk', 'https://www.youtube.com/watch?v=L2U330Z92cs', ''),
  ('30305ab9-ba42-5335-b626-cd69bc638a7f', '0019e978-9c8e-51d9-8c50-4c2198a92fa4', 'Forward Sprint - Ladder', 'forward sprint - ladder', 'https://www.youtube.com/watch?v=_JM8D429qis', ''),
  ('63c6b512-2519-5da3-a2f1-4be5b0982151', 'd78aa8cf-05a9-519a-81a1-f9cd90b66cbd', 'Forward Step Down', 'forward step down', 'https://www.youtube.com/watch?v=b-NQreALLRQ', ''),
  ('e11bfd77-dd95-5ae8-a1b3-c2ddefb8e81c', 'ac4af5e3-714f-5955-9f3d-667cbc769d98', 'Frog', 'frog', 'https://www.youtube.com/watch?v=GamB-DbXUc0', 'Lie on your back with your arms out the side, palms up, and hands relaxed.
Bend your knees and place the insides of your feet together.
Center your feet along the mid-line of your body and let your knees drop slowly down to the sides.
The soles of your feet should now be touching.'),
  ('8b52a43a-064c-5bbc-a2cc-8dd5bd54b1be', '7b5e8ea2-b7ea-5a54-b407-5a97e05d91fa', 'Frog Pump', 'frog pump', 'https://www.youtube.com/watch?v=e-Kn5QHPthE', ''),
  ('950ef15b-faf0-547c-996a-3327bdd4f993', '5523e6d6-5290-57ff-97e1-ac3d0b04d4ce', 'Frog Situp', 'frog situp', 'https://www.youtube.com/watch?v=TLJbFKgkonQ', ''),
  ('4304b53e-84e2-5105-8ccf-b38877da1817', 'fbd50bd2-0bc5-5756-886d-69bc71cffd6c', 'Frog Stretch with IR', 'frog stretch with ir', 'https://www.youtube.com/watch?v=4iJiEX5D9WQ', ''),
  ('61bd2245-4cc6-57b2-903a-899b3e5fde17', 'db64babb-6665-5803-bbbd-67d2d62ad349', 'Frogger', 'frogger', 'https://www.youtube.com/watch?v=ueGvIOHMZG0', ''),
  ('0e8bf044-2670-584f-9bc6-0e12a05d02af', '8c9f1c7f-6f8c-5ee1-ba4c-0d43b8883105', 'Front Barbell Reverse Lunge', 'front barbell reverse lunge', 'https://www.youtube.com/watch?v=y3QURaFE5FA', ''),
  ('729f897a-2e51-589f-b33b-a60939025287', '7db42323-340a-5b14-995a-c6bf65181288', 'Front Plate Raise', 'front plate raise', 'https://www.youtube.com/watch?v=hFo-LIkCozU', ''),
  ('9d1f436d-e0c7-557d-af97-9cac5211dbff', 'b93756aa-890d-5ed7-bd83-733457038259', 'Front to Side Delt Raise', 'front to side delt raise', 'https://www.youtube.com/watch?v=gOpTdTXrWN8', ''),
  ('7bd84e2d-ef07-5d02-95d5-288118586109', '5530bf4d-7456-5cd6-9125-6c4cacdf4c71', 'Full Body Stretch', 'full body stretch', 'https://www.youtube.com/watch?v=EluKn9nQ_iY', ''),
  ('8b2c5a53-ccf7-506f-b87a-d3efe293a562', 'db7aa023-9260-5ba5-9c82-996c09e4d664', 'Full Body Warmup', 'full body warmup', 'https://www.youtube.com/watch?v=JnFfPhYSOVE', ''),
  ('ab3320f6-46a7-50f0-83f5-49b644ebb0cf', '96d9e3b8-9170-5b2e-bfdb-4cde9f003dd3', 'Full Range Lateral Raise', 'full range lateral raise', 'https://www.youtube.com/watch?v=b2R-W2efN-g', ''),
  ('fe0e46af-740a-5eb9-842d-bcd450e9b265', '35dba9cf-ebd5-5d68-85ae-24575d2a24cb', 'Gate Pose', 'gate pose', 'https://www.youtube.com/watch?v=rI_AyQsLUNs', ''),
  ('14994af6-60e3-5910-8ee6-537e99f7a677', '38625bd7-516a-5718-84a2-004ef9858c53', 'Gladiator Deadlift Carry', 'gladiator deadlift carry', null, ''),
  ('24ffcad2-8d51-58f1-a324-f27214385b0e', 'dcaa50ca-a6b1-5645-ba07-ffbf738a3611', 'Gliding Leg Curl', 'gliding leg curl', 'https://www.youtube.com/watch?v=j7htqe3K0vA', ''),
  ('42d0d98c-227b-569f-b8bb-87efa98a44cb', '208379d1-17b7-535b-a1ea-d407c173c226', 'Glucose', 'glucose', null, ''),
  ('5f88375c-ac54-58e2-b159-9ae6fb947620', '3c3d490f-2b73-54c2-9ef0-8806f7a24996', 'Glute Bias Leg Press', 'glute bias leg press', 'https://www.youtube.com/watch?v=MwPWMFbzsj4', ''),
  ('561b4938-35e6-5e1b-9950-a5f4382a583a', '1be97d46-ec31-5c00-8145-c9af95515246', 'Glute Bridge Alphabets', 'glute bridge alphabets', 'https://www.youtube.com/watch?v=9fmLaKWGw30', ''),
  ('7a12110c-3590-5596-864e-f2cf4f9ab08f', '6ac0fcf5-2040-574b-b85a-76f618393f34', 'Glute Bridge Hold', 'glute bridge hold', 'https://www.youtube.com/watch?v=jRqbYj7LrIU', ''),
  ('71beb7c1-9e72-5495-aedb-04eb3a454a07', 'ce4c34f7-0125-5190-8e39-be5bb1636cda', 'Glute Bridge w/Abduction', 'glute bridge w/abduction', 'https://www.youtube.com/watch?v=n3_G3eMLoYI', ''),
  ('e212b9ca-febb-5873-a60b-56d77d551aac', 'c6d6ea4d-7747-5e60-b192-b9378c057896', 'Glute March', 'glute march', 'https://www.youtube.com/watch?v=MJwQ94J8_pE', ''),
  ('89911944-c981-5d4f-acf5-f925dbf98b86', '795a2b16-7891-56ab-869d-e424b7fbeb73', 'Glute Med Kickback', 'glute med kickback', 'https://www.youtube.com/watch?v=9njHZnzqVR8', ''),
  ('f1ac7aa0-1d26-5d30-b431-298084e32d7b', 'ca15215b-dff4-51ae-adb9-375d888eeb58', 'Glute Medius Hip Thrust', 'glute medius hip thrust', 'https://www.youtube.com/watch?v=Rvw9cpZ2Z1Q', ''),
  ('adec439e-39da-57ed-a781-6cbc2523a47a', 'a063100b-311e-5dd5-b3b6-488022a3a615', 'Glute Stretch', 'glute stretch', 'https://www.youtube.com/watch?v=gE6mJ0VjK7Y', ''),
  ('50cd6164-64f9-5431-bc64-e4dd44acca7e', 'c91eba79-ad1c-5170-9b3e-7ef3d6625d43', 'Go Green', 'go green', null, 'Consume 70% - 80% foods that are alkali-forming and life giving. (green vegetables, lemons, limes, avocados, almonds)

Add fresh lemon to your water daily!'),
  ('61beb59d-dc43-5eb4-81ae-e2076c27f87a', '1b8b46ad-67bf-5444-b166-8d9cdf3bb08e', 'Gobelt Squat Hold', 'gobelt squat hold', 'https://www.youtube.com/watch?v=erafWsJ21Xw', ''),
  ('f9a8a4b5-318a-5232-ab52-6a5ec2ccfaf7', 'e401cafe-1a0c-5a2b-a54c-25385a12fcea', 'Goblet Box Squat', 'goblet box squat', 'https://www.youtube.com/watch?v=GvPjiRl_vlE', ''),
  ('c4acfed8-6d45-5b55-87bc-2a4dfcbd40a7', '90490e53-b855-54c8-8e97-6f03bc37eea3', 'Goblet Press', 'goblet press', null, ''),
  ('ff745c9d-97ad-552a-99ff-4c4987455bb1', '2743fe2e-d92c-5211-a6c0-ed766b00ce75', 'Goblet Shoulder Press', 'goblet shoulder press', 'https://www.youtube.com/watch?v=3OzSbbCZwsc', ''),
  ('b22524ee-1997-500d-b042-ed73b6491fdb', '56962a81-7b16-5cf4-935d-9f4aaeb59a59', 'Gravity Drop', 'gravity drop', 'https://www.youtube.com/watch?v=HLOec2zBUWo', 'Wearing rubber soled shoes for traction (tennis shoes, etc.) stand on a step or stairway as though you were climbing upward. Feet are parallel, and hip-width apart.
With one hand or both, hold onto railing or other object for support.
Edge your feet backward until the heels are off the stairs and your are hanging onto the stair with the balls of your feet.
Make sure feet remain pointed straight ahead. Let the weight of your body drop your heels off the stair.
You will feel a great stretch in your low leg musculature. The key is to keep your hips over your heels and your shoulders in line with them also.
Hold.
What this E-cise™ does
This exercise forces proper loading of all the load joints of the body by physically stacking them one atop the other.'),
  ('19bc7599-b688-5cf0-8765-1a0c36911d52', '6052f692-3623-53f2-b835-13cc3a98d18d', 'Hack Squat', 'hack squat', 'https://www.youtube.com/watch?v=EHx7dXiyzR4', ''),
  ('0c06cf79-7552-572f-81c5-cea277e6a783', '3416c36d-268d-5154-be3d-f1ac5a8221a4', 'Hack squat goodmorning', 'hack squat goodmorning', null, ''),
  ('c1b68d3d-3f44-56b4-afb2-5f17aafae738', '5f833a6d-3e48-5f97-8fcc-e06c43a5b975', 'Half Foam Roll or Slant Board Calf Stretch', 'half foam roll or slant board calf stretch', 'https://www.youtube.com/watch?v=tcr4-5Pgz1Q', ''),
  ('dffdc712-3e66-52de-b24f-b4f013996610', 'e78ee6b8-9f53-5b54-9d1c-e52c73e583bb', 'Hammer Strength Chest Press', 'hammer strength chest press', 'https://www.youtube.com/watch?v=J0bk27OD8ac', ''),
  ('9a6b0ec9-ce2a-5e24-9120-30dda8675993', 'a0871a3a-57af-5b7b-9e0d-24f471e4d83e', 'Hamstring Bridge', 'hamstring bridge', 'https://www.youtube.com/watch?v=sa6isoM003Q', ''),
  ('cd353be8-ba93-5a7c-9db7-c49e986a7ada', '18f4dcd9-5e09-5d7a-bf23-90a626fe1dae', 'Hamstring Roll', 'hamstring roll', 'https://www.youtube.com/watch?v=i8SQyavHe7w', ''),
  ('0b7ded2c-cb19-58a5-aa9c-20113ad13957', 'e8e8b578-11da-5a7d-b1fa-b3da7088247e', 'Hamstring Walkout', 'hamstring walkout', 'https://www.youtube.com/watch?v=gRqYP8gmW80', ''),
  ('53d0a937-30dc-5fe6-a9e1-5dbb5ae53d5c', '3d67f2de-1ec6-5fdb-a9a2-1230912a44f5', 'Hand and Finger Motor Work', 'hand and finger motor work', 'https://www.youtube.com/watch?v=4o1iRDFm8Ww', ''),
  ('c94f4169-f0ed-58d1-8633-4c8acd8a1834', 'c0b4b7da-914e-597e-b765-1481da5f87fb', 'Hand Release Pushup', 'hand release pushup', 'https://www.youtube.com/watch?v=ScplcTOzCNg', ''),
  ('bb5274f1-73e6-5f68-8b44-f4920ea9df5e', '8384bc87-2b46-53b2-94ef-8f91e6e4385c', 'Handstand Hold', 'handstand hold', 'https://www.youtube.com/watch?v=LwnOCipO4QY', ''),
  ('3bef7975-7de7-5ad8-a6bc-9cf0c356bbc5', 'df55d96c-ecd0-5c19-8d1b-5193d10f8c04', 'Handstand Pushup', 'handstand pushup', 'https://www.youtube.com/watch?v=_z6JgP219T8', ''),
  ('7d04ddba-b7ec-5526-981c-c6612ccaf4a0', '9a02bea1-186f-5be8-9a87-bd2ad6026778', 'Hanging Knee Raise', 'hanging knee raise', 'https://www.youtube.com/watch?v=Nw0LOKe3_l8', ''),
  ('3891012b-1c72-5a4f-a2ba-745dc98e0739', '898dde26-bbc3-5c17-a551-539fa8d5bec3', 'Heel Elevated Goblet Squat', 'heel elevated goblet squat', 'https://www.youtube.com/watch?v=jHtONlh5_ZM', ''),
  ('8fc5dc8c-472a-526f-8732-24a534d8dd5f', 'd26750a2-11ce-50f8-8aa2-f1fd4b095d1c', 'Heel Elevated Single Leg Squat', 'heel elevated single leg squat', 'https://www.youtube.com/watch?v=X7gjVx8AuaU', ''),
  ('f0ad57aa-c59f-5642-a5cb-8ed33144e787', '139c50eb-c3e5-5da0-b81c-07f53ad52ac8', 'Heel Elevated Wall Sit', 'heel elevated wall sit', 'https://www.youtube.com/watch?v=IlKLvYYxS0U', ''),
  ('5f57b566-97de-526c-ae9d-dc1d9fea785f', 'ed2a0597-3464-5325-a0ae-dd320e982d85', 'Heel Sides', 'heel sides', 'https://www.youtube.com/watch?v=38xz_sRgj8Q', ''),
  ('73b2fdff-118a-5ecc-bc1d-7a5116e19060', 'bb8d0471-55f0-583e-9395-1886fbb08c37', 'Hello Dolly', 'hello dolly', 'https://www.youtube.com/watch?v=5xZB1KlF83Y', 'Lie on your back with your head and shoulder blades lifted off the mat. Raise your legs 6 inches off the ground, straight but not locked. Open and close your legs. Press your lower back into the mat and pull your belly button in toward your spine. Keep your abs contracted and head and shoulder blades off the mat.

Add a resistance band around ankles or above knees to make it more challenging.'),
  ('c7c5774e-c430-54ea-b629-c1e5ba22f151', '982f33e3-57c8-51f7-8f61-95f664699ed2', 'Helms Row', 'helms row', 'https://www.youtube.com/watch?v=KOovN98G8Rk', ''),
  ('0094b2a0-8430-5f11-9538-66cb63133f0d', '1da728b7-c754-51e9-8ea7-0e508eef0047', 'High Band Sissy Squat', 'high band sissy squat', 'https://www.youtube.com/watch?v=4Lru_6WtLo4', ''),
  ('3cfb8fb1-81a3-5604-8e2b-42eb1bb4fc08', '662366fd-887c-547d-8953-916bc25dbd21', 'High Incline Chest Fly', 'high incline chest fly', 'https://www.youtube.com/watch?v=XowJ4Ur9NZk', ''),
  ('14176913-d261-51a5-810a-bf081911834d', '38ab23af-b567-5934-bb15-c4016634e113', 'High Incline Press', 'high incline press', 'https://www.youtube.com/watch?v=DoVvJXukJ0k', ''),
  ('aa4722c8-c73b-558e-a6f4-e68dd93cad8e', '4d2074f0-bda6-5470-9288-3f649f276b33', 'High Step UP', 'high step up', 'https://www.youtube.com/watch?v=KGyVfgh0fhk', ''),
  ('97360b6e-8e46-5fed-a838-bead5fcbdf08', '33caa6d2-556f-5229-9e4d-5f911d247e66', 'Hike w/Weight Vest', 'hike w/weight vest', null, ''),
  ('57b5515a-63fe-59fa-8fcd-c32751a722b9', '06411aa8-3e54-5e29-874a-43f420d76f4e', 'Hindu Squat', 'hindu squat', 'https://www.youtube.com/watch?v=9AD6AKjxN3c', ''),
  ('dd9a8d72-0760-53ed-966b-cbc9364d02a2', '805c802b-7ce2-5c7e-a9e9-7e2ee4f2836d', 'Hindu Squat on Freak Athlete', 'hindu squat on freak athlete', 'https://www.youtube.com/watch?v=XCTWNdkWOYY', ''),
  ('d23d6210-055d-5b20-852e-6a9cf20829db', '293291ab-bbb8-58e8-8dc4-bba141356a39', 'Hip Abductor Machine', 'hip abductor machine', 'https://www.youtube.com/watch?v=3JN8aXMHkF0', ''),
  ('5ab10ae9-1b54-51da-ac56-fa2f6850f856', 'f557f62d-689a-5b2e-a68e-a7cbecabaa2d', 'Hip Airplane', 'hip airplane', 'https://www.youtube.com/watch?v=bHhW_rQGk_E', ''),
  ('99907606-dbea-56d8-9af2-993c5e7b8ef0', 'f30cbe24-13ba-5e65-b76d-9c20a4a6f737', 'Hip Circle Forward Backward Walk', 'hip circle forward backward walk', 'https://www.youtube.com/watch?v=1SHYl9nQu1w', ''),
  ('4b7c5ae9-ce43-51f1-bb7f-518d40a62f6a', '043c13d1-656c-5905-aa73-b426e9392a7d', 'Hip Circle Glute Bridge', 'hip circle glute bridge', 'https://www.youtube.com/watch?v=CrTaG3U3AJc', ''),
  ('3fb637ce-affc-50a0-b510-69fa4e17d785', '80e68563-afe8-5d2a-a5eb-97e773162b27', 'Hip Circle Glute Kickback', 'hip circle glute kickback', 'https://www.youtube.com/watch?v=Tfy4FoVi7pk', ''),
  ('6045b6dd-bc2b-555b-bb5d-ab1836a66d9a', 'ad530dbe-c8e3-57d4-a59e-c53382540904', 'Hip Circle Lateral Band Walk', 'hip circle lateral band walk', 'https://www.youtube.com/watch?v=Q6KRnmJBSXQ', ''),
  ('e7fbe8ed-0811-5fa1-9952-94489e0e50eb', '191b671c-92aa-59cf-9253-b844779a4bdf', 'Hip Circle Squat', 'hip circle squat', 'https://www.youtube.com/watch?v=JL69gGhIDCE', ''),
  ('6987746f-c471-55b6-9d19-fbd1dc5d194c', 'b1193d10-41f6-53a4-8f51-8bcbb6536a89', 'Hip Circle Straight Leg Kickback', 'hip circle straight leg kickback', 'https://www.youtube.com/watch?v=RvNVHfubzxQ', ''),
  ('3f6e380f-4c29-5e19-8d1c-3fab16dc58fa', 'afac1866-b47a-52a2-9e21-d599c8ae5e63', 'Hip Drop and Lift on Box', 'hip drop and lift on box', 'https://www.youtube.com/watch?v=_iFUZc75_Ys', ''),
  ('a3147981-8400-57e7-a697-4a39ea55bf3c', 'a635ccce-a5e5-55eb-832c-b10590ff3b48', 'Hip Mobility Exercise', 'hip mobility exercise', null, ''),
  ('9152ea05-dd7c-59de-9ac0-281aec8d0981', '7ff35f8a-2f05-5a93-8cb5-87cb7531c143', 'Hip Supported SL Romanian Deadlift', 'hip supported sl romanian deadlift', 'https://www.youtube.com/watch?v=6ZNzDiigqO4', ''),
  ('a6625fda-1fb9-52cd-bf6c-8b8412fdd036', '349ef8dd-ba8f-596e-afc4-2de0d547c4a7', 'Hip Thrust on Decline Bench', 'hip thrust on decline bench', 'https://www.youtube.com/watch?v=lwcpImsqpMY', ''),
  ('bf50c6de-02b3-5bb8-a6ba-148b6b0cb4f4', '9dc07ce7-8141-5b4b-9c15-db5459f9a3e1', 'Hooklying Glute Contractions', 'hooklying glute contractions', 'https://www.youtube.com/watch?v=SbNEvHS8V-g', ''),
  ('e2c6cd6f-65a0-5017-bd85-976227b883f7', 'd85c17eb-cd4c-5c98-ad00-7d1b23448425', 'Hooklying Knee Pillow Squeezes', 'hooklying knee pillow squeezes', 'https://www.youtube.com/watch?v=y6yh7Qc6FtE', ''),
  ('31f02eae-1e61-5828-87aa-df7a17b82e85', '6a540cef-00ef-58f3-8dd7-af5d6cb4dd9f', 'Horizontal Tricep Ext', 'horizontal tricep ext', 'https://www.youtube.com/watch?v=RST-pybes74', 'https://youtube.com/embed/RST-pybes74?feature=share'),
  ('5018459b-a683-501b-93a8-ef5bf8029ff7', 'c16b930a-f62b-561b-a1ef-a0eddb365ae6', 'Icky Shuffle - Ladder', 'icky shuffle - ladder', 'https://www.youtube.com/watch?v=vA1pvtXHNhw', ''),
  ('5cf04fef-2732-5f9c-ba2d-8f52d6a0a45a', '017f5ef3-c3e3-5a0f-a1e3-5d48851f3764', 'In and Out Jump Squats', 'in and out jump squats', 'https://www.youtube.com/watch?v=RIMT0Rv-lRk', ''),
  ('7b9be014-da89-50e3-8c05-0083d4a9951f', '947d69d8-99e5-56d1-8b7d-940bd54e9a10', 'Inchworm to Spiderman Lunge', 'inchworm to spiderman lunge', 'https://www.youtube.com/watch?v=he6YBNUn0zE', ''),
  ('1e90a84d-3f7d-521b-87dc-fef864311b08', '60c4437f-bdd7-5a21-bb58-25d1bb78a282', 'Incline Bench Lat Pulldown', 'incline bench lat pulldown', 'https://www.youtube.com/watch?v=-btrP6O6jh0', ''),
  ('3b7efc90-b138-55c1-9355-55591802ce5c', 'b9f75031-e5ee-5d7f-90dd-a657facc9aa5', 'Incline Side Lying Lateral Raise', 'incline side lying lateral raise', 'https://www.youtube.com/watch?v=KsoFrzJrd2E', ''),
  ('7fae5366-72e6-5e18-bb06-cb9598789a3d', '25f908fa-cc41-5825-8988-45860cfbb3d8', 'Incline Skull Crusher', 'incline skull crusher', 'https://www.youtube.com/watch?v=I4rHRH5lsls', ''),
  ('5960e4bb-9cbf-5869-9115-1d9f7ca927aa', '2adb1d52-fe1a-523c-b763-4b60e46f8970', 'Incline Treadmill', 'incline treadmill', 'https://www.youtube.com/watch?v=38vUyIo69ww', ''),
  ('bdf0d5e5-1ff4-554d-a97d-bffd2db26280', '5c0ddc69-0ca3-5e50-87c2-b1b0e99b9753', 'Inline Gluteal Contractions', 'inline gluteal contractions', 'https://www.youtube.com/watch?v=gvLQLBbReHg', 'Stand with your feet in-line with each other so that the toes of the foot behind are touching the heel of the foot in front.
If your menu directs you to do so, stand with 2-3 inches between the toes of your back foot and heel of your front foot.
It is very important that your feet remain pointed straight ahead through out the e-cise.
In this position, squeeze and release your buttocks muscles, keeping your thighs and stomach muscles relaxed.
Repeat as directed on your menu.
Switch sides and repeat.
Fun Facts
Promotes lateral hip stability in a vertically loaded position.'),
  ('89cd9b67-6f10-5181-b70c-055f7f3bfbae', 'a6de3eb9-59a5-5b46-a4d5-e35924660907', 'Inverted Row', 'inverted row', 'https://www.youtube.com/watch?v=KOaCM1HMwU0', ''),
  ('b89498ad-5fab-5d12-9e1d-08f79bf3189e', '4c34daa7-43c7-50f0-97b7-958fd2625fc3', 'Iso Quad Contraction', 'iso quad contraction', 'https://www.youtube.com/watch?v=26hnV630E3Q', ''),
  ('e19f79d7-c850-5906-b37b-f88decf27e94', '50fc4e0d-a6d7-509e-9e83-2face0e9aa4d', 'Isolated Hip Flexor Lifts', 'isolated hip flexor lifts', 'https://www.youtube.com/watch?v=Q9RkVg637D4', 'Lie on your back with your knees bent and your feet flat on the floor pointed straight ahead.
Place a towel under your lower back if instructed to do so on your menu.
Place arms out to sides at a 45 degree angle with palms up.
Keep your upper body relaxed throughout the e-cise.
Lift the heel off the floor on the non moving leg thoughout the set.
Lift the opposite foot 3 to 6 inches off the floor and then return it back to the floor.
Keep the knee of the foot you are lifting in line with the shoulder and the foot in line with the knee.
Switch legs and continue.
Repeat as directed on your menu.
Fun Facts
Promotes unilateral hip flexor engagement for both hip flexion and stabilization.'),
  ('6948152d-0b7d-5711-a6ea-fd6cc4cb0d45', '0fd64759-e8a0-5313-9c58-ec083b023708', 'Isometric Lateral Raise', 'isometric lateral raise', 'https://www.youtube.com/watch?v=EMy3NsqdSUw', ''),
  ('45967588-8008-5589-a5b0-95aad2e8fd4a', 'd299e770-fc8d-55e4-8e8d-acc338fe2f48', 'Isometric retraction', 'isometric retraction', null, ''),
  ('d84fe475-4e2c-525f-b30b-282413e8effb', '05d73b69-4a41-5a61-994f-37c4bf07dc77', 'Jackknife Situp', 'jackknife situp', 'https://www.youtube.com/watch?v=Og-eiX8utJg', 'The jackknife can be done by lying flat on your back with your arms extended overhead and your feet raised slightly above the floor. The jackknife is completed by slowly bringing your straight arms toward your hips, and lifting your upper torso off the floor.'),
  ('557f1c84-a9fa-5c46-a7dc-0a49628d2007', 'b23d8d8d-21aa-5ee9-a77b-580fecb1d87a', 'Jefferson Curl', 'jefferson curl', null, ''),
  ('34ea0ae0-5e17-5a7f-bf89-b14e07648cb8', '97ced9ae-182f-52ad-840c-1d64d32821b6', 'Jefferson Lunge', 'jefferson lunge', 'https://www.youtube.com/watch?v=rsSsFM4qCf4', ''),
  ('582007cf-36b1-5d9b-ab4c-885f41b61ee3', '4ec50986-0951-5dcb-b62a-c78689695008', 'Jog', 'jog', 'https://www.youtube.com/watch?v=BJm4zQJVbrY', ''),
  ('fcdbb5ab-934e-5514-bca4-f660e6766dda', '1ded6b5f-0191-53cd-aa01-10b11286246b', 'Jumping Lunge', 'jumping lunge', 'https://www.youtube.com/watch?v=y7Iug7eC0dk', ''),
  ('73b2b114-139c-503b-bd76-56820ab23e82', 'b741697d-ce07-5c8e-9ae1-277963060048', 'Jumping Mountain Climber', 'jumping mountain climber', 'https://www.youtube.com/watch?v=iHjaVJih6ak', ''),
  ('5f6a1651-7835-5427-8fcd-b0c9e118c1be', '5b015be4-10cc-59b3-b38f-63ee65f3a3b1', 'KB Situp Press', 'kb situp press', 'https://www.youtube.com/watch?v=aD5jua_iVJc', ''),
  ('519fac12-510f-5223-a394-1f7fe94bdce8', 'ffe7be26-fe0d-5f6c-b54c-a5f427ed4320', 'KB Sumo Deadlift', 'kb sumo deadlift', 'https://www.youtube.com/watch?v=M9iMVsTtUmc', '1) To set your feet in a proper position, get a wide stance. Place the kettlebell behind your heals.

2) Turn your feet out so that they’re facing roughly 45 degrees.

3) Bend and grab the kettlebell with both hands. Always looking forward, never down

4) Extend your body to a standing position by squeezing your glutes. Push through your heals.

5) Repeat.'),
  ('7c4386e6-a036-5cdc-b478-1269932b5d06', '7673057d-3aad-5a88-bea9-098b8865a618', 'Kettlebell Belly Breating', 'kettlebell belly breating', 'https://www.youtube.com/watch?v=y6zZ1CYtY7E', ''),
  ('41853a36-2c2b-5cee-bc3e-8091a28daa23', '804e9963-913b-5944-a06e-57a90194822a', 'Kettlebell Deadlift', 'kettlebell deadlift', 'https://www.youtube.com/watch?v=M9iMVsTtUmc', '1) To set your feet in a proper position, get a wide stance. Place the kettlebell behind your heals.

2) Turn your feet out so that they’re facing roughly 45 degrees.

3) Bend and grab the kettlebell with both hands. Always looking forward, never down

4) Extend your body to a standing position by squeezing your glutes. Push through your heals.

5) Repeat.'),
  ('bbf76058-8675-53bd-8d45-df4b1bb23fe8', '90f6b0c1-335f-565e-b6d8-a3082c71b784', 'Kick Sits', 'kick sits', 'https://www.youtube.com/watch?v=gSz8_9AJxwI', ''),
  ('75384903-b275-55e0-aeef-ac98b39debdc', '9c587c63-5299-5596-abab-0bbd26a0c1fa', 'Knee Banded Barbell Squat', 'knee banded barbell squat', 'https://www.youtube.com/watch?v=vpCec7gqDxE', ''),
  ('dd177539-83f8-506b-9fa9-02afa9a1e333', '4c1847aa-5ba3-5e6d-afa2-ffdcf6f164b3', 'Knee Mobilization', 'knee mobilization', 'https://www.youtube.com/watch?v=gbuBPQ4eCX8', 'Affix a thick "monster band" to a stable object about 18" from the floor (knee height).
Face the stable object, put the affected leg through the band, and place the band over the proximal portion of the gastrocnemius (just below the joint line).
Assume a split stance position, with the affected leg posterior and the unaffected leg anterior.
Move far enough from the wall to ensure tension is maintained on the band throughout the entire oscillation.
It may be helpful to place the unaffected leg on a low step; this aids in preventing the anterior leg from adopting a position of terminal knee extension. It is also recommended that set-up allows for the use of the arms against a wall or piece of equipment to aid in stabilization.
Internally rotate the foot of the affected leg so that the 5th metatarsal (pinky toe) is pointing forward.
Additional Emphasis on Tibial Internal Rotation: Take a step laterally, pinky toe point forward, and continuing to focus on squeezing the gluteus maximus at the end of each rep, will place more emphasis on tibial internal rotation and lateral compartment posterior to anterior mobilization.
Gently flex and extend the knee, moving 2 - 4" inches, as if doing a tiny, end-range lunge; contract the quadriceps and gluteus maximus at the top of each rep.
Continue oscillating 2 - 4", at a tempo of 1 - 2 oscillations per second, for 15 - 30 seconds.'),
  ('1191eea2-76d3-5d1f-9245-915f83333a37', 'b3529770-f450-5787-aad1-cc4dc388dba3', 'Knee Raises for Strengthening Hip Flexors', 'knee raises for strengthening hip flexors', 'https://www.youtube.com/watch?v=Y2t-_VPDIAU', ''),
  ('296c77e3-64de-54ac-81b5-4de140e7aa93', 'e0f7cc56-af68-5c0e-be74-52b680f7bbf0', 'Knee Supported Step Back', 'knee supported step back', 'https://www.youtube.com/watch?v=nhfNYcCzYrY', ''),
  ('d2c4a4f3-bd17-55b6-814b-aaaf5bf3df17', '4ff6c162-4105-5a0a-8450-b679eaf2132d', 'Knee To Wall', 'knee to wall', 'https://www.youtube.com/watch?v=ElrpduJn92Y', ''),
  ('34ff3c43-cdfc-5bc4-99f4-9c3a139aa39c', '6dfcffae-4559-5ab7-b3bd-bcc87882230e', 'Kneeling Cable Face Pull', 'kneeling cable face pull', 'https://www.youtube.com/watch?v=8gX2kjRTkqs', ''),
  ('1779ce1a-3b67-57e2-9fd2-cde4862d4a80', '2e73d2f9-cf46-5552-88c5-f24ab3936c3c', 'KOT Squat', 'kot squat', 'https://www.youtube.com/watch?v=Gvliu9e0TdM', 'Use a half foam roller or a slant board'),
  ('8cf517ea-6f3f-5816-9edf-06bdb8733700', 'e5bcec5a-8bd7-55f9-94e3-3e44296138ad', 'Landmine Clean and Press', 'landmine clean and press', 'https://www.youtube.com/watch?v=5wajdN37yGM', ''),
  ('eb3fc85b-f059-5e60-89ff-2643afc4d929', '7e822a30-5b37-57ca-95fd-d9abae933c10', 'Landmine Squat', 'landmine squat', 'https://www.youtube.com/watch?v=_mfORB47xMs', ''),
  ('c24fd47b-2537-5900-b88f-82af923d5d00', 'c775686b-8a67-5f2f-b2a4-f45301fa3293', 'Lat Pull Down', 'lat pull down', 'https://www.youtube.com/watch?v=eJBv483DFDU', ''),
  ('aed57840-b8e8-5dca-bea7-c253ff701864', '5d20a124-c468-581d-9195-757c73a73b11', 'Lat Pulldown with V-Bar', 'lat pulldown with v-bar', 'https://www.youtube.com/watch?v=o8DLNpjv9sY', ''),
  ('6ba7e504-12aa-5b3e-a093-142f40226b41', '6e4f4563-f982-5fb2-ab0e-6b4969146340', 'Lat Shrug', 'lat shrug', 'https://video.trainerize.com/videos/21972126/31fbc8c8-c570-42bb-902d-4d67edd6930a/HD.mp4', ''),
  ('ba2caadb-77a8-5029-9a2d-e948eab2b6fe', '924e3a5e-745f-5cca-a171-5ed809392c7b', 'Lateral Banded Monster Walk', 'lateral banded monster walk', 'https://www.youtube.com/watch?v=rPTkrAJ6Fh4', ''),
  ('3b74a77b-5209-5dcf-b298-e777885cb630', '88dd4163-e5f0-5d92-afee-aca5d18c51b4', 'Lateral Banded Toe Tap', 'lateral banded toe tap', 'https://www.youtube.com/watch?v=2UOBqqLwfnM', ''),
  ('30f5e422-5730-5e39-ac2d-e499e604ba2f', 'bad59f48-e60d-52b4-9580-6d2ac7e9d94f', 'Lateral Bound', 'lateral bound', 'https://www.youtube.com/watch?v=McBg7nru_hI', ''),
  ('109951c1-0395-5902-a90e-9e5d84794fd9', 'ec501a7a-fc1b-552b-a67b-d9e3d64c789b', 'Lateral Box Squat', 'lateral box squat', 'https://www.youtube.com/watch?v=wyZJb0f7o7k', ''),
  ('7a9a9cd7-e993-506f-9205-c1c6a84c5279', 'e7221796-85de-5cac-8ba5-9caed586ef24', 'Lateral High Knees - Ladder', 'lateral high knees - ladder', 'https://www.youtube.com/watch?v=RwiLbuo3ODQ', ''),
  ('145dfc45-9bae-5dae-a322-b1620f4abcc5', '8114b208-8137-5404-b6b8-eec57dbcc451', 'Lateral Kickout on Glute Kickback Machine', 'lateral kickout on glute kickback machine', 'https://www.youtube.com/watch?v=TC12B0T7M4Q', ''),
  ('cf8c4e70-7e04-566d-aa68-e0568fddc1d5', '83b660d9-52ec-52aa-be4d-de8623581a95', 'Lateral Leg Lift', 'lateral leg lift', 'https://www.youtube.com/watch?v=NfH0WSmCJgs', ''),
  ('d7767f09-ce85-5128-861c-bbf1717021e9', '86b3a29c-0f9b-5730-8405-984a145bd22f', 'Lateral Lunge w/Leg Lift', 'lateral lunge w/leg lift', 'https://www.youtube.com/watch?v=FtlU8ttlx_Y', ''),
  ('ce395e27-8562-5daa-95dd-d9dacdaf23fc', '1c2665c4-21a5-56ad-a52d-1216a2781f09', 'Lateral Single Leg Kneeling Hip Thrust', 'lateral single leg kneeling hip thrust', 'https://www.youtube.com/watch?v=hUXGS6suvGk', ''),
  ('599eb372-e921-51c6-91e4-afc7c48b34d7', 'e2c70488-28c3-5f1c-87e5-dff16fae2a09', 'Lateral Split Squat', 'lateral split squat', 'https://www.youtube.com/watch?v=Oq4-liGV0G0', ''),
  ('58931725-315f-5141-ad00-8bb5f5a000e5', '6600b49d-9a09-5572-aaeb-6047d5680c17', 'Lateral Step Up', 'lateral step up', 'https://www.youtube.com/watch?v=GThrNeGcjGc', ''),
  ('8f658c4b-6d3f-5ae5-8e83-7b388bdacbda', '89786655-2aff-5da2-b457-0a28c3f78a18', 'Lateral Walking Pushup', 'lateral walking pushup', 'https://www.youtube.com/watch?v=GAwT4IsB14Y', ''),
  ('ece59880-2e74-57dc-aadf-0365186587c1', 'ed16f4dd-26a5-56c7-be8d-3fe34b150e0c', 'Lateral Weight Shift Over Stance Leg', 'lateral weight shift over stance leg', 'https://www.youtube.com/watch?v=VF99BeCbnHI', 'Beginner hips-that-shift drill. Demo is a close match to the book drill.'),
  ('f614c9e5-f4cd-5ddf-9f31-e5f1f3d22c37', '1ca68fbb-ff02-5b48-ae1c-1bc39095e3f8', 'Lateral Weight Shift Over Stance Leg (Reps)', 'lateral weight shift over stance leg (reps)', 'https://www.youtube.com/watch?v=VF99BeCbnHI', 'Beginner hips-that-shift drill; demo is a close match to the book drill.'),
  ('b22c7858-9ec9-559c-bd15-4e7fb72d2580', '275ff2f6-e5b6-5f1f-b7a1-c3df8f14d68b', 'Leaning Lateral Raise', 'leaning lateral raise', 'https://www.youtube.com/watch?v=WxAKPTOmYSw', ''),
  ('1ff2f6f8-0fa5-5cbf-9e45-ef4616e461a3', 'ba4b60a3-f2af-5a4e-8fdc-67b97d7a3892', 'Leg Ext on Cable Machine', 'leg ext on cable machine', 'https://www.youtube.com/watch?v=x6pugyBrmMM', ''),
  ('4873ddcc-ee9d-51e6-a04b-e8a9b0ee797a', 'a18d4ce2-8d9e-5e42-b5e9-6d2f441f2cce', 'Leg Lift Over Block', 'leg lift over block', 'https://www.youtube.com/watch?v=PYPzH-XY8lA', ''),
  ('d67d8b56-3610-5125-bac9-49156d7dcf07', 'db3d00e7-e562-5fef-b759-c3da2db10347', 'Leg Step Down - Pull Up', 'leg step down - pull up', 'https://www.youtube.com/watch?v=ee3lC7iLfss', ''),
  ('0d0d3f77-776d-5a5d-9dd9-74e168f9f63e', '6072db95-c956-5029-a5ea-53ccf6fa1fbb', 'Legs on Chair Pose', 'legs on chair pose', 'https://www.youtube.com/watch?v=Fhvo0zahxyM', ''),
  ('69cd156b-0f11-56d9-8ea5-ee1d7fedd3ef', 'dd7da324-50b4-5dbb-8f2a-44e653c3316b', 'Locust Pose', 'locust pose', 'https://www.youtube.com/watch?v=1jflO_tZg_M', ''),
  ('ede2144b-b16d-5626-b4d0-c799e2eadbbb', 'a7b09437-b7f0-5261-8974-6c2c58703a3a', 'Low Lunge', 'low lunge', 'https://www.youtube.com/watch?v=s_k2TOt0Jo8', ''),
  ('0e94163e-5e84-5b76-8e50-445b3f139ca4', '888d7a55-91e6-56c8-8b95-c80ba340d44e', 'Low to High Face Pull', 'low to high face pull', 'https://www.youtube.com/watch?v=kYrTlSYilIQ', ''),
  ('09a6c81f-1b22-5cfd-be81-f0e55b5b9a78', '62ad612e-ee94-53db-8924-e2d44518f2b1', 'Lower Body Self Myofascial Release', 'lower body self myofascial release', 'https://www.youtube.com/watch?v=MQb-TE5esg0', ''),
  ('7ead2d21-fd95-5cf7-8ab0-def613d7348f', 'e032ea4b-b0b6-526c-ac42-fcd957ceae6b', 'Lower Body Warmup Routine', 'lower body warmup routine', 'https://www.youtube.com/watch?v=hKm3G57ICQY', ''),
  ('0a5bce6c-71a1-53bc-9641-b9a419caf2bd', 'a81bf6bf-00f0-5807-87a4-83e300c06af5', 'Lowerbody Stretch Routine', 'lowerbody stretch routine', 'https://www.youtube.com/watch?v=Zo974EA7d2A', ''),
  ('89dfced2-0e32-56c3-9619-4f7edf96ca90', '32f22b48-3f54-5d38-9b83-bfe4c15a2e52', 'Lumbar multifidus activation', 'lumbar multifidus activation', 'https://www.youtube.com/watch?v=EEJ1MgJA7Fk', ''),
  ('b28d3c7b-1509-587f-ae3e-5d104c579fb9', '8603e0e7-633d-5b00-89f6-eac0f71880a8', 'Lunge Isohold', 'lunge isohold', 'https://www.youtube.com/watch?v=869fS-uDgz0', ''),
  ('1b486015-2ae1-570a-a2ae-7645c2d852aa', '93ce287a-3b96-5b8f-8d0f-eca18c69f110', 'Lying Banded Scap Pulls', 'lying banded scap pulls', 'https://www.youtube.com/watch?v=7Btkuq0RQ2c', ''),
  ('597eeca5-314c-5934-814e-0fa053a9dacf', '5a4095c6-2c11-5b8b-ace0-ad8c2d7bae73', 'Lying Figure 8', 'lying figure 8', 'https://www.youtube.com/watch?v=B1aDGGajI3w', ''),
  ('6b1843c4-9a5c-52cd-9350-42432e8bc018', 'aa9d0351-8fef-510a-b874-1a024ca2db13', 'Lying Hack Squat Machine', 'lying hack squat machine', 'https://www.youtube.com/watch?v=fUu6vgi7djY', ''),
  ('dc4a8e65-f6ac-5025-acad-b6e0aa79b162', 'aae7beaf-f93d-557e-9d30-79f4a16eca23', 'Lying Lateral Bend / Banana Stretch', 'lying lateral bend / banana stretch', 'https://www.youtube.com/watch?v=KR23jZLHjmY', 'Beginner spine-bending drill. Demo is a close match, not the exact book drill.'),
  ('db701e28-7cee-5570-b6b2-c7fd1fe724bd', '6cfad6e5-1aee-5622-a3e0-c78a8e96f0fe', 'Lying Low Band Leg Pull In', 'lying low band leg pull in', 'https://www.youtube.com/watch?v=k1B478QT0eU', ''),
  ('df3e3be6-092f-5459-9baa-4247d1a26820', '3c989b78-0a05-5078-b1d7-d5580cf59b07', 'Lying Marches', 'lying marches', 'https://www.youtube.com/watch?v=9ZRHPCwMmtQ', ''),
  ('43e7798f-e054-5852-af8c-93a6c4753cd5', 'adcecfed-ec4f-542a-9bf3-999469f6afc7', 'Lying Pelvic Tilt', 'lying pelvic tilt', 'https://www.youtube.com/watch?v=44D6Xc2Fkek', ''),
  ('2d111900-a11e-575b-bd37-45137caad001', 'aa94921c-73c4-5f32-95db-c8e6357a04a9', 'Man Maker', 'man maker', 'https://www.youtube.com/watch?v=2-6EPLtSLwU', ''),
  ('1b854763-f41e-5352-9b82-06963ea053ae', '39528b41-ce13-5de2-b77a-94d00214a923', 'Manmaker', 'manmaker', 'https://www.youtube.com/watch?v=iMNnvhg1JcM', ''),
  ('2ca47873-8a1b-50b6-bd6e-a7e711ac097a', 'f764b516-f2bd-5e44-8a5c-01e68fae67c7', 'March in Place', 'march in place', 'https://www.youtube.com/watch?v=9wl_AiNhYP0', ''),
  ('b8373675-97f8-5b5b-9e6d-3ebbb4d5b00d', '5795d513-a9e6-58e8-842b-44f143aec4f9', 'McGill Crunch', 'mcgill crunch', 'https://www.youtube.com/watch?v=2naoyUMxE20', ''),
  ('1eda75b7-313f-5103-8fe7-030823c4057b', '4f5c5a72-1c01-5453-9331-77b4d6985840', 'Meditation', 'meditation', null, 'Choose a free meditation app that will help you learn to meditate.'),
  ('301978fd-1a6a-53e2-b40f-86ef5ffb9dd2', '6daf7584-3233-5677-a4ef-482a223ae623', 'Mobility Class at APF', 'mobility class at apf', null, ''),
  ('6b5e9f59-d4b5-56cd-9043-db8bebdca233', 'f9bd7db3-77e6-5d15-829b-b94247961719', 'Modified Floor Block', 'modified floor block', 'https://www.youtube.com/watch?v=PYwdm-4TXVc', 'This exercise promotes passive pelvic and lumbar extension by changing the position of the upper back.
1.  Lie on your stomach with your forehead on the floor.
   • Your feet should be pigeon-toed and your buttocks relaxed.
2.  Elevate your bent arms 4 to 9 inches by placing your forearms and elbows on blocks.
3.  Breathe and relax your upper body.
4. Hold for 6 minutes. 
NOTES:    
• Do not press your arms into the blocks.
• If this hurts your arms, lower the height on the blocks.
• Let your stomach and chest fall into floor causing your hips to tilt forward.'),
  ('a5194ba3-1a53-59d6-ad06-a6e8ea781898', 'fc421c14-91a5-53b6-8930-287d2ab5c422', 'Modified Plank', 'modified plank', 'https://www.youtube.com/watch?v=xoljlUvGZZ0', ''),
  ('252ff19f-faab-5e3b-a7d1-4817be940c1b', '05933b6d-9875-58cf-ba31-218198031e4b', 'Modified Pushup', 'modified pushup', 'https://www.youtube.com/watch?v=SVfWdQTyEMs', ''),
  ('06852ab1-98c3-53ad-be99-1ea9d3a02627', '97a8612f-40bd-5841-9433-7a70af170aa2', 'Modified Side Plank', 'modified side plank', 'https://www.youtube.com/watch?v=lvpPNjRQONQ', ''),
  ('37bba1e5-4ec1-5dde-866b-a9a38a3fd66c', '458b8811-3c99-567b-801e-64f0e3702cf8', 'Multifidus Rotation', 'multifidus rotation', 'https://www.youtube.com/watch?v=COFNXxcmOyg', ''),
  ('a5abdace-56c1-5a80-85de-403c2c016709', '5dee033d-bde4-5ebf-809d-695a8afa5fd4', 'Mummy Kicks', 'mummy kicks', 'https://www.youtube.com/watch?v=ujp_u3aJPGE', ''),
  ('8943467c-416c-545f-a435-58b331567e61', 'ee0bf84d-e78d-55fa-b630-8955d39af9c6', 'Narrow Stance Squat', 'narrow stance squat', 'https://www.youtube.com/watch?v=qJM0mibGqqY', ''),
  ('60cf9e0c-e341-560b-bbae-86f5af2ea8bf', '7524eb38-0454-5aaf-82bc-6b22f206bbf2', 'Nerve Floss for Neck and Arm', 'nerve floss for neck and arm', 'https://www.youtube.com/watch?v=vXFp8aS7E4g', ''),
  ('0b56bfb2-3302-523a-bbf7-c30077c6285d', '9688a4fe-4592-518d-aeb7-f51926c7468f', 'Neutral Grip Lat Pull Down', 'neutral grip lat pull down', 'https://www.youtube.com/watch?v=i69Iuc9Ieuw', ''),
  ('67fd1f5f-da01-5377-a59b-487bfbe19879', 'edfe455f-531d-5719-ba15-d420919d6eb1', 'Noose Pose', 'noose pose', 'https://www.youtube.com/watch?v=8NWHexLkU88', ''),
  ('0dc05195-5d6b-51a9-83eb-ffdc757ee0d5', '82a0554f-34f2-5e9a-87c1-9533e8bde817', 'Nordic Curl Freak Athlete', 'nordic curl freak athlete', 'https://www.youtube.com/watch?v=yP624eAY55E', ''),
  ('46717a23-6185-525d-8182-c487a448b265', 'b4d6ed1c-3ee2-5f5c-a29f-1dafff8e60f8', 'Nordic Hamstring Curl', 'nordic hamstring curl', 'https://www.youtube.com/watch?v=nT6HlfnLTMI', ''),
  ('393dfa37-b83f-5597-867f-220ef7408399', 'e8ac6113-83a2-5c1e-9278-01cc6292c08c', 'Obturator Internus Leg Lift', 'obturator internus leg lift', 'https://www.youtube.com/watch?v=g7XW3TCs_RM', ''),
  ('fcc09844-d577-5981-8053-97fca79d1beb', '6a4d2a3d-b347-5c79-b4e0-3e681f3c0f9d', 'Obturator Muscle Triset', 'obturator muscle triset', 'https://www.youtube.com/watch?v=wYEnldl5yA0', ''),
  ('32c1254c-a610-5136-90da-df83cc19f5f9', 'eed8ab55-f7b9-5431-8a25-7e6d5ed083e2', 'One Arm Cross Body Chest Fly', 'one arm cross body chest fly', 'https://www.youtube.com/watch?v=X-7i1u5Abms', ''),
  ('255010ae-2d16-5be4-922d-f2f018a456cd', '497a8986-c906-512d-85ae-83faba74fd17', 'One Arm Dead Stop Row', 'one arm dead stop row', 'https://www.youtube.com/watch?v=SfxyPV0bVuA', ''),
  ('99c5aab9-56d9-5498-b6f8-cdb272650157', 'e4ead616-ff2f-57ae-b2e2-1d64a4ca4521', 'Overhead Carry', 'overhead carry', 'https://www.youtube.com/watch?v=xOqrGtEg-6U', 'You''ll find no better exercise for building the shoulders, serratus, and obliques. Bring the barbell up to an overhead position – either by doing a power clean and push press or a power snatch – and walk. Use about 20-40% of your push press; any more and you won''t be able to drive your car afterwards.'),
  ('acc83435-ef2e-5daf-9b5e-121135ada035', '9578f209-85aa-54fa-af82-e422c20e16e8', 'Overhead DB Hold', 'overhead db hold', 'https://www.youtube.com/watch?v=QKsPGwXjxjM', ''),
  ('181f0527-ae9a-51f7-aeb1-d9cfb2d6d833', '6557ab07-0efc-5682-99c8-0c9b41935403', 'Overhead Press on Powertec', 'overhead press on powertec', 'https://www.youtube.com/watch?v=WHUFwNe1SjE', ''),
  ('e9ce7ccb-1b6f-5231-a1b2-5137f13464f7', '4a37a846-808e-5600-9a77-1d5d010a490a', 'Pallof Hold w/Cable', 'pallof hold w/cable', 'https://www.youtube.com/watch?v=_kLiyBpsRaQ', ''),
  ('95df613b-c785-5d21-b68e-4b91cb4d7152', 'c4608513-1df3-5c89-b164-b0543e7d5b40', 'Palms Up/Palms Down On Thighs', 'palms up/palms down on thighs', null, ''),
  ('85f50ea6-3441-546c-8ff4-60b0e7ab57d4', 'a3fa63ae-28d3-56fa-bcbd-b52e07b59e25', 'Parallel Squat', 'parallel squat', 'https://www.youtube.com/watch?v=ErO_MeK0cT8', ''),
  ('c61c784f-eefd-562f-a143-5bf42c868e77', '51778f1b-b90e-58d5-994a-eff1ae6b5d33', 'Partial Romanian Deadlift', 'partial romanian deadlift', 'https://www.youtube.com/watch?v=9IH_QvwC9HY', ''),
  ('8cf9086c-f0ca-5c5d-a459-2d186c12a755', 'a4bd1ec1-1469-528d-ae6e-b1e393452859', 'Pause Bench Press', 'pause bench press', 'https://www.youtube.com/watch?v=NudCjXj1R2M', ''),
  ('aca11c70-2e99-5b22-a3aa-a9fdfc2ea64e', '0732fede-a33e-547a-8ab3-7d6a99a2bd7a', 'Pause Deadlift', 'pause deadlift', 'https://www.youtube.com/watch?v=x0HwxfglZEU', ''),
  ('9b431e46-a551-58e9-a1e5-d801d538fa70', '8eac582d-e3b8-5f3d-af7e-df99cddd35b7', 'Pause Flat DB Chest Press', 'pause flat db chest press', 'https://www.youtube.com/watch?v=jESZ0On70l0', ''),
  ('6d06011d-c0dd-5672-9fba-d3216df12ae8', '75cc527e-b420-5ce2-9071-c94c27534c05', 'Pause Leg Press', 'pause leg press', null, ''),
  ('3ce97b1d-196a-531a-807a-b6653a13549f', 'b00dcaf5-3da2-5903-9278-212d445368b2', 'Pause Squat', 'pause squat', 'https://www.youtube.com/watch?v=dx2NSC2PsI8', ''),
  ('e215579f-f12c-5901-8b80-69153653f4cb', '28e2f22f-4b83-52eb-994c-a22e8b9f823c', 'PD 5 Minute Dexterity', 'pd 5 minute dexterity', 'https://www.youtube.com/watch?v=2G6pHQJEbWQ', ''),
  ('55bac019-b5d1-5ad1-bee9-643abf762cc2', '851c2810-40dc-5502-bc5f-85f9dda43eb1', 'PD 90/90 Hip Switch', 'pd 90/90 hip switch', 'https://www.youtube.com/watch?v=m51AZSXMvEA', 'No leaning on elbows.'),
  ('1f1ddf32-ef0d-5149-90a7-24f4dd38b8a5', '4bbf9e9e-e8eb-56b0-84cd-5cc94a576685', 'PD Agility Ladder In-In-Out-Out', 'pd agility ladder in-in-out-out', 'https://www.youtube.com/watch?v=SybJ4cCnR64', '3 passes; switch lead foot every pass.'),
  ('5693b528-cbeb-5fc4-a72e-c93fda4f3e4f', 'e008c420-2eb1-5a13-9520-c23477e06d0e', 'PD Alternate-Hand Tennis Ball Wall Toss', 'pd alternate-hand tennis ball wall toss', 'https://www.youtube.com/watch?v=l6FDHTMwmcc', 'Tennis ball off wall, alternate hands; round 2 count down from 50 out loud.'),
  ('f85ea529-f96f-58ef-8e17-79e30038850e', '89745d2c-e78c-548a-956e-1517bf2e4bae', 'PD Backward Treadmill Walk + Count by 7s', 'pd backward treadmill walk + count by 7s', 'https://www.youtube.com/watch?v=x19d9ArkhDc', '1.5-2.5 mph, fingertip touch on rails only (no hard left grip); count back by 7s.'),
  ('9f7bd007-640f-53b7-adad-bb3cca8e38cf', '93967169-b5a3-5237-8342-25f896b69354', 'PD Backward Walk + Alphabet', 'pd backward walk + alphabet', 'https://www.youtube.com/watch?v=v0ox_3qAvU8', 'Walk backward 20 m saying A-Z (round 2: Z-A). Reach back with toe, chest tall.'),
  ('10c0c043-c0e2-5372-9ee2-ed3c4b925a2b', 'df34b7da-956c-5bcb-b8cc-3a5bebd36fc9', 'PD Big Fast Cross-Body Punches', 'pd big fast cross-body punches', 'https://www.youtube.com/watch?v=MgZM_WEXkpg', 'Big, fast punches across the body.'),
  ('886f554a-76c4-5ba9-8f7f-963bf970d033', '76ede313-d889-5a2d-ac6f-7e13ce5878cc', 'PD Big Step Forward & Reach Overhead', 'pd big step forward & reach overhead', 'https://www.youtube.com/watch?v=rDiit1GfGLk', 'Big step, reach both arms high, return. Big and deliberate.'),
  ('c6986026-01dc-59e2-b5c5-135f7ebfc67b', 'e8532ebb-0394-585f-9fc6-9592f200e657', 'PD Big-Step Walk', 'pd big-step walk', 'https://www.youtube.com/watch?v=GPYxuRRg3u8', 'Long stride, heel first, big arm swing.'),
  ('31174c20-f8bb-560d-87b7-30fff1e3a9c9', 'fcf46658-c337-5291-8fea-73f89e897228', 'PD Called Boxing Combos', 'pd called boxing combos', 'https://www.youtube.com/watch?v=JBS6xlcQxp4', 'Coach calls numbers (1-2, 1-2-3, 2-3-2). Big punches, pivot back foot, no snapping left elbow.'),
  ('d9cab488-470d-588d-9666-e6bb3a249a9d', '1061b611-28c3-511f-b807-449d332571e1', 'PD Called-Direction Lunge Steps', 'pd called-direction lunge steps', 'https://www.youtube.com/watch?v=zmqsxj2BueA', 'Coach calls front, side, back or cross at random; bodyweight.'),
  ('9eaa4c34-fc07-55fa-bd96-2e82b3585633', '57eaf01b-3219-59aa-9775-5d4bd2777529', 'PD Carioca + Count Back by 3s', 'pd carioca + count back by 3s', 'https://www.youtube.com/watch?v=CEYAefegfVo', '15 m each way while counting back by 3s.'),
  ('3e3291c7-c246-5929-b2bd-d2189077a9ee', '87c82c26-1917-51a4-b34c-cf565f56a520', 'PD Clock Lunges', 'pd clock lunges', 'https://www.youtube.com/watch?v=fEmZcxh03-g', 'Picture a clock on the floor. Call the number out loud as you lunge to it: 12, 3, 6, 9, then reverse the order. Switch legs. Return to center each time.'),
  ('e3150c9d-5186-5ea8-81c2-f2caa5a9ff19', '09c284b7-133c-561a-9ab2-2219acc8b41c', 'PD Clock Reach with Support', 'pd clock reach with support', 'https://www.youtube.com/watch?v=2MOUTQSfXUw', 'Hold support; reach to each clock number.'),
  ('0a2a6a95-45f8-5aaf-a4da-30887cc88662', '92bb2280-ebf5-5b06-9774-231ed48b9bb3', 'PD Coin Rotation', 'pd coin rotation', 'https://www.youtube.com/watch?v=Z7ldiSzMVDs', 'Fingertips only; round 2 name foods A-Z at the same time.'),
  ('1fdd6658-4b65-5c73-8fe9-b27808bf3f65', 'a05c34bc-721e-56f6-99d5-74b9801524b9', 'PD Cone Color Reaction Tap', 'pd cone color reaction tap', 'https://www.youtube.com/watch?v=IfelA6mVWQc', 'Coach calls a color; move to that cone, tap it by hand, return.'),
  ('898b36d7-d6a6-5aa1-94b3-5bbfc4f0897b', '0d522fb1-5dea-5ead-b622-f4a27f536f74', 'PD Cossack Squat', 'pd cossack squat', 'https://www.youtube.com/watch?v=nLNqEQ4B6XI', 'Bodyweight only.'),
  ('7330ea1e-f55e-5873-ba56-4ab9ed9725fd', 'bdc02159-1261-58b0-a669-30dde444da7b', 'PD Cross-Body Toe Touch', 'pd cross-body toe touch', 'https://www.youtube.com/watch?v=xeY-Cofynwk', 'Reach hand to opposite toe, alternate.'),
  ('1c9ba0ba-57af-59b1-99c2-3e2838a0bf35', '5946cfa5-1f4a-50e1-9253-31357943ce10', 'PD Dual-Task Category Walk', 'pd dual-task category walk', 'https://www.youtube.com/watch?v=gH65Gpy1deQ', 'Side-step 20s each way naming things in a category, no repeats; big steps.'),
  ('80262709-42c1-52f3-acb7-ecae195c667d', '26897d55-920e-5555-8ac0-b016a272d173', 'PD Fast Feet', 'pd fast feet', 'https://www.youtube.com/watch?v=eT5M1goPDhY', 'Stay upright, quick small steps, hold support if needed.'),
  ('566fc428-5464-5e36-afc1-1dee35f8c560', 'fd740186-6cd6-57f9-8c62-c7cdbbd85e63', 'PD Fast Sit-to-Stand', 'pd fast sit-to-stand', 'https://www.youtube.com/watch?v=IpYTC8KP4pI', 'Stand up fast, sit down slow and controlled.'),
  ('79743f1e-ceae-5f4b-9da4-82f2d4369a3e', '72a32ca5-b5fb-5004-948c-7e688f15f9b7', 'PD Figure-8 Walk with Head Turns', 'pd figure-8 walk with head turns', 'https://www.youtube.com/watch?v=EaWPPTgQB2M', 'Walk figure 8 around 2 cones turning head side to side.'),
  ('cbba3acb-8121-54b9-8488-166602a4ddfd', 'fb820a81-61b5-5cde-9574-f0ae560998fe', 'PD Finger Opposition Speed Taps', 'pd finger opposition speed taps', 'https://www.youtube.com/watch?v=gou9KfSEaXg', 'Tap thumb to each finger fast, both hands; round 2 hands go opposite directions.'),
  ('d46f0820-68a4-5dde-b02d-95b9b9df9e29', '1060cd0d-8152-59be-ad45-2cf84e38190a', 'PD High-Knee March with Big Arm Swing', 'pd high-knee march with big arm swing', 'https://www.youtube.com/watch?v=1IC-B4A91Ds', 'Knees high, big arm swings.'),
  ('7d13b95c-519c-51f1-a3d4-48ae749e8203', '04109985-032b-5b79-9a54-a4f02d64aa95', 'PD Lateral Step with Big Arm Reach', 'pd lateral step with big arm reach', 'https://www.youtube.com/watch?v=XshPb01nlgY', 'Big side step, arms reach wide.'),
  ('a711f530-9473-5498-9e19-3ec38562b59a', '5fb89bda-5055-59ed-8177-346befcc76ff', 'PD March with Opposite Arm Overhead', 'pd march with opposite arm overhead', 'https://www.youtube.com/watch?v=gtREOQEihcU', 'March, lift opposite arm overhead.'),
  ('0f2f6e64-3ec5-5f1f-9517-f018b8cb8b5b', '0148d37d-942d-53ff-b6f4-75c409fb077f', 'PD Open Book Thoracic Rotation', 'pd open book thoracic rotation', 'https://www.youtube.com/watch?v=YMswmjk7Qj4', 'Arms straight, eyes follow the hand.'),
  ('2aa4ea0c-abf9-5975-b49a-c588bf9fcadd', 'da18448b-401c-5c85-9e52-5caf3b55109c', 'PD Reactive Tennis Ball Drop & Catch', 'pd reactive tennis ball drop & catch', 'https://www.youtube.com/watch?v=BzG8DYyX01M', 'Coach drops ball without warning; catch after one bounce, alternate hands.'),
  ('f9d568cb-2571-5987-9d41-99bd1be2a13d', '16f5c141-2a4b-537d-a4dd-1e77f706fc33', 'PD Self-Paced Boxing Combo Memory', 'pd self-paced boxing combo memory', 'https://www.youtube.com/watch?v=JPu105IQpOI', 'Pick a 4-punch combo (e.g., jab, jab, cross, hook), memorize it, and say each punch out loud as you throw it. Big, fast, full-extension punches. Change the combo each round.'),
  ('a7ceab19-b0fe-503c-a43a-1adb815f806c', '3a27b432-6e83-5a27-9d46-5d831f511280', 'PD Single-Leg Balance with Support', 'pd single-leg balance with support', 'https://www.youtube.com/watch?v=8xRDWe3pj30', 'Hold a rail or chair; stand tall.'),
  ('0c4eb503-1893-5255-bfec-425a4787069c', '52d779f5-c6f6-5a03-bbb0-756a4a66cafa', 'PD Sit-to-Stand to Overhead Reach', 'pd sit-to-stand to overhead reach', 'https://www.youtube.com/watch?v=WMW971jtJCI', 'Stand up and reach both arms big overhead.'),
  ('584997d4-a38b-5a40-b7d1-ab9fc2d2e001', 'ddfa1fb9-0953-57fb-ac90-d8f621ca545d', 'PD Skater Hop to Stick', 'pd skater hop to stick', 'https://www.youtube.com/watch?v=9_jLW6VkU8A', 'Hop side to side, land softly on one foot and stick it for a 2-count before the next hop. Count your hops out loud.'),
  ('34440ab5-9d2f-5743-ac25-b2c3e9a78a94', 'c76d59ae-7215-59b4-b587-6dcfb1672c29', 'PD Standing Trunk Rotation', 'pd standing trunk rotation', 'https://www.youtube.com/watch?v=M8f8rDxESi8', 'Arms wide, rotate big through the trunk.'),
  ('965c2da8-8056-5e04-b676-a7f839dd65d6', '4b423ae6-d536-5914-9788-c961c784af64', 'PD Tandem Stance & Walk', 'pd tandem stance & walk', 'https://www.youtube.com/watch?v=Q_tsw4zO0QM', 'Heel-to-toe; stand near a wall or hold support.'),
  ('2f7d1d41-a341-5758-9506-82185bba963a', '1e8de1ac-cbfb-518c-99c2-6bc0facd28db', 'PD Tennis Ball Floor Bounce Cross-Catch', 'pd tennis ball floor bounce cross-catch', 'https://www.youtube.com/watch?v=h568Wi3O34U', 'Bounce a tennis ball on the floor with one hand and catch it with the other. Keep alternating. Count catches out loud.'),
  ('074f3a6b-58d1-571a-a508-e353b6652b9d', 'b98437e7-6d8a-5f18-974f-585c6bcbb721', 'PD Tennis Ball Hand-to-Hand Toss', 'pd tennis ball hand-to-hand toss', 'https://www.youtube.com/watch?v=Fyaq7ttT2gQ', 'Arc toss hand to hand; 2nd set count back by 3s from 100.'),
  ('5cb96b99-1bf1-5156-bfe3-15fdacc5f9bf', '64f1b074-35f7-5a2c-90b6-2c9e1b4ab7ff', 'PD World''s Greatest Stretch', 'pd world''s greatest stretch', 'https://www.youtube.com/watch?v=-CiWQ2IvY34', 'Support on hands, not elbows.'),
  ('c235e3bd-0f47-5dca-8358-05526ef4607f', '05d23343-08d9-585b-9ae2-ff672e99cdd5', 'Pelvic Muscle Contraction', 'pelvic muscle contraction', 'https://www.youtube.com/watch?v=ulVIA539_2Y', ''),
  ('9fcd6f55-c171-5154-99f3-9609e07e204a', '2d469dad-7a9d-57a2-8bed-99010a114d83', 'Pelvis Rock w/Foam Roller', 'pelvis rock w/foam roller', null, ''),
  ('f08ecb41-4774-52e9-9a52-9f451c480034', '5cb55ea5-5217-5606-9133-faa66e5899f4', 'Pendlay Row', 'pendlay row', 'https://www.youtube.com/watch?v=VGN-bmbYFdA', ''),
  ('b45def6f-8e45-5c84-bf9d-1bd1aeb33e95', 'dac676b7-480a-55fe-9942-5e0966f7a5f2', 'Pendulum Lunge', 'pendulum lunge', 'https://www.youtube.com/watch?v=zDGTgPXrwUg', ''),
  ('b5a3c120-c0b3-5dac-afea-6042325460cc', '6c1f54b4-bada-5acf-9b07-dc34e97bf9b1', 'Pendulum step up', 'pendulum step up', null, ''),
  ('cd622944-d797-5f67-8250-fbeec12c3674', '9052ca26-9ddb-5e50-b81c-0e2dc3d039b9', 'Pin Squat', 'pin squat', 'https://www.youtube.com/watch?v=NO9mkilY26g', 'How To Pin Squat
Set the safety pins inside the squat rack so that when you reach parallel in your squat, you can touch the pins.

Unrack just like you would your normal squat, descend slowly until you touch the pins, pause briefly, then fire back up to the lockout.

It’s important to touch the pins very lightly – like a ninja! Don’t let the weight of the bar settle onto the pins.

Knee and Groin Tendinopathy
The pin squat is one exercise that can be used when a lifter has knee or groin tendinopathy (tendinitis). This is assuming your squat form is already correct, of course.

Set the pins at a height where you can squat down with pain at a rating of 3 or below. If you’re experiencing less pain from workout to workout, you can slowly drop the pins down one hole at a time until you are back to a full range of motion squat.'),
  ('9f3d072d-c134-5879-9307-61d971dec9bc', '21fedd68-6c2b-5f77-8232-835c0ae1650c', 'Pinch Grip Plate Hold', 'pinch grip plate hold', 'https://www.youtube.com/watch?v=iqFfUXpauAs', ''),
  ('c764fe3d-5b26-5800-b191-3dd25ca26c7f', 'f0a74342-ffb8-5014-99c0-98023bcd1125', 'Plank Jack Pushup', 'plank jack pushup', 'https://www.youtube.com/watch?v=ZG4ncHcMgIA', ''),
  ('f28fdd04-dd9e-5b65-ab7b-c6c06e89e596', 'c93243f3-5ee8-5d06-965f-e30befa9dd0e', 'Plank Knee Tap', 'plank knee tap', 'https://www.youtube.com/watch?v=MVJkiYJrCTk', ''),
  ('7504b739-445d-538e-a5f0-5a2aecacb67f', '9822282a-bf2a-5ca8-9724-1636dc1e1624', 'Plank Weight Transfer', 'plank weight transfer', 'https://www.youtube.com/watch?v=kjYuUQidCtY', ''),
  ('beb79ac2-8557-545e-875b-930e2e7089e1', '0c3ed06a-5d3f-5071-a5da-c6550bd409b3', 'Plank with Leg Lift', 'plank with leg lift', 'https://www.youtube.com/watch?v=F5UHTZ9wzpw', ''),
  ('5be1fdc0-35f8-5796-82a3-4e1dfcd249cb', '0caf63cd-a404-5965-8d96-f0976af75649', 'Plank with Pelvic Tilt', 'plank with pelvic tilt', 'https://www.youtube.com/watch?v=ZHaB-6PiNQ8', ''),
  ('f76f87b8-83f4-521e-ae8d-ae7f08a7b0a1', '25b79338-7ead-5691-aa93-3e5926ae6efb', 'Plate Adduction', 'plate adduction', 'https://www.youtube.com/watch?v=uoxAm2dSkb0', ''),
  ('4918bee0-3eee-5a40-b32f-1d246b1be60c', '546fa708-f5b4-5850-80d7-5778b4f7031d', 'Plate Halo', 'plate halo', 'https://www.youtube.com/watch?v=3Zy05g7T1vk', ''),
  ('4cc95f0c-c9e2-50a6-a868-f3121bcaf072', '3bbdd010-8f70-500c-a32b-8c9a2410bbd1', 'Plate Pinch Carry', 'plate pinch carry', 'https://www.youtube.com/watch?v=_P48FTDuVds', ''),
  ('a93fa653-6f67-57c8-a601-2047805714ad', 'd97c6c9a-a379-5a3d-9f38-a616b9bf1d56', 'Plate Press', 'plate press', 'https://www.youtube.com/watch?v=kOCGylkisWA', ''),
  ('c34052bd-84e5-5d2d-accc-a5df93151877', '45b632d5-987e-52f3-b616-15e6ad6b7b0d', 'Plie Jump Squat', 'plie jump squat', 'https://www.youtube.com/watch?v=V8FBR0tgF2s', ''),
  ('5e90d2fc-a899-5dba-a27a-8f315d7ff258', '0a8f489d-ac3b-556b-8973-3a96026f4d88', 'Plie Squat', 'plie squat', 'https://www.youtube.com/watch?v=FPeq0s4jDxw', ''),
  ('cc7928e7-933d-5392-b79c-ab1b952af02b', '4e9c645a-1e48-5e91-b32c-15a9450a5848', 'PNF Star', 'pnf star', null, 'The PNF Star pattern activates your anterior oblique sling - a critical system for rotational strength, core stability, and coordinated movement. 

🔹 Execution:

From side plank, reach your top arm (left arm) Straight forward while also extending the left leg straight out this should create a lengthened position/stretch.
Engage your left oblique and right inner thigh (adductor) as you twist slightly — don’t collapse or rotate the hips.
Return to neutral, let is stacked over lower leg, arm is bent as if you were doing a side crunch start position.'),
  ('a882394f-4055-5ea9-b8a8-66bb852aa719', '0a0a00be-1058-5a94-83c9-245b6f66252c', 'PNW Deadlift', 'pnw deadlift', 'https://www.youtube.com/watch?v=wZtyIoxOqUM', ''),
  ('c1722b14-6a51-5ca5-be76-63885e222ecc', '43724730-268f-5fbf-8f70-60afa984289f', 'PNW Floor Press', 'pnw floor press', 'https://www.youtube.com/watch?v=sXbk8Wh0XJU', ''),
  ('64ab0d3e-1961-51fd-b2e0-ff4ec8a1d293', '08260dad-a598-5b4a-8af9-f171b7ebfa07', 'PNW Goblet Low Box Squat', 'pnw goblet low box squat', 'https://www.youtube.com/watch?v=GOwJSWKlQ0A', ''),
  ('c406d928-572b-5c24-968e-c71a720ab960', '3e49db51-ef31-50fd-92ba-4778266d0f17', 'PNW KB Swings', 'pnw kb swings', 'https://www.youtube.com/watch?v=ADcv1n_EFR8', ''),
  ('28d59872-3707-5f31-a206-cba08866e817', 'e84a5c50-4faf-5a54-aae9-7057e2ba9468', 'PNW Manmaker', 'pnw manmaker', 'https://www.youtube.com/watch?v=2pWBcHs4E2w', ''),
  ('3e72c3a0-4852-5d7c-aefd-6c8e0832f2b6', '5610f192-fe0c-5151-b433-189533fb4600', 'PNW Situps', 'pnw situps', 'https://www.youtube.com/watch?v=xj_QkDiQDEU', ''),
  ('23d228e5-fe74-52f8-b88e-67c3a343e103', 'ac6d200a-4674-5d8e-975a-eeb4002c79eb', 'PNW Squat Press', 'pnw squat press', 'https://www.youtube.com/watch?v=ICDhyX9xwXs', ''),
  ('d0123609-ec1c-5754-918d-24683872857b', '6ed88d95-2194-518b-bd3e-41c889648915', 'PNW Step Ups', 'pnw step ups', 'https://www.youtube.com/watch?v=3RR6PVkyNCg', ''),
  ('ff905177-3290-5d0a-8fca-2553747cc7d1', '981ed943-c1d3-5249-afef-9b9049fcdc90', 'PNW Suicide Runs', 'pnw suicide runs', 'https://www.youtube.com/watch?v=k98nWJboPsY', ''),
  ('146b6d70-6d20-5fbf-afca-4a4e0fcaa30b', '476ba7dc-17ff-597c-bf63-6ad21f208738', 'PNW Wall Ball', 'pnw wall ball', 'https://www.youtube.com/watch?v=UEstFrZT6e8', ''),
  ('02019114-c6c8-52d3-b38d-7f8579914266', 'b74abe60-b1fc-598c-bd1a-29f86398d0be', 'Poliquin Pulses', 'poliquin pulses', 'https://www.youtube.com/watch?v=Ik1VVrd1NSg', 'You can use a slant board or half foam roller'),
  ('5a56f907-01a9-5111-ac9a-36c199389b02', '16f3da05-8624-5786-87d5-a8b87ff5cedf', 'Poor Man''s Leg Extension', 'poor man''s leg extension', 'https://www.youtube.com/watch?v=QSaM43NNFbM', ''),
  ('157c8dbb-c03b-580f-b548-73e86d6508b9', '92f6b586-432c-5e0d-9e7d-4896d6351298', 'Pop Squat', 'pop squat', 'https://www.youtube.com/watch?v=FyKI1hBNoEI', ''),
  ('8243f3e8-3027-5746-9403-b9ee666ce730', '40e1d4bd-289a-5404-9092-f17a332b1392', 'Pose', 'pose', null, 'Hold your poses for 1 min each'),
  ('7674b1dd-512f-59a3-9803-548d97380ab2', 'f23bcd4b-9876-5b4e-8523-1bb700c8d952', 'Pour the Milk', 'pour the milk', 'https://www.youtube.com/watch?v=SexvQkGikJA', ''),
  ('9b14e1fb-15c4-58f9-b1c2-74c964e11c3b', 'fd381775-1829-53fd-be25-f129406a79e7', 'Power Breaths', 'power breaths', 'https://video.trainerize.com/videos/21907461/8d7258ca-2b7c-4aab-b65e-f0c8b81dd740/HD.mp4', 'Breathing is the ratio of 1-4-2. Inhale-Hold-Exhale

4-16-8'),
  ('7e120619-061f-5924-940c-79442e44250d', '0a72d356-75c9-51c5-bbe5-9f2e2ae8030f', 'Powertec Chest Press', 'powertec chest press', 'https://www.youtube.com/watch?v=xZdcYHaXRco', ''),
  ('3ffe85bb-9607-56ee-bf4f-5a5fd969eca8', '16d96508-5cbd-5fb1-a65f-45a7e1a02484', 'Preacher Curl on Stability Ball', 'preacher curl on stability ball', 'https://www.youtube.com/watch?v=rafnTaCOxM0', ''),
  ('d3fdc846-c1d9-579c-a19b-c2cbc1ca1734', '3139d8d6-43eb-5db9-9ae8-21ef0c4590bd', 'Prone Ankle Squeeze', 'prone ankle squeeze', 'https://www.youtube.com/watch?v=H24E_nJina8', 'Lie face down on the floor resting your forehead on your hands.
Your elbows should be out to the side.
Place a pillow between your ankles/feet.
Curl the pillow up to your buttocks and hold with 90 degrees bend in your knees.
Squeeze the pillow with your ankles/feet and release.
Repeat as directed on your menu.
Fun Facts
This exercise works the pelvic stabilizers using external rotators of the femur.'),
  ('63783791-0a2d-5290-957a-8dd713535be4', '40443c4c-da20-5dbf-a4c9-38a26c6b3dbe', 'Prone Glute Press', 'prone glute press', 'https://www.youtube.com/watch?v=BlPEr9tCb2A', ''),
  ('c668f3ab-ac19-5f74-b259-1a558b0d8ff8', '2eb7399a-952e-59d7-8437-db38fc8e07ad', 'Prone Hamstring Curl', 'prone hamstring curl', 'https://www.youtube.com/watch?v=x4aLje2kGKU', ''),
  ('dbe596f3-f60b-5155-bb5d-70713dad9c5b', '3abdb5a1-b610-5fee-9eed-178fd248fc41', 'PT w/Amy', 'pt w/amy', null, ''),
  ('3a2cfc63-8f1e-519e-a6db-d30a30424dd8', 'a915e080-4195-5973-bb76-9cd8af881395', 'Pull Up', 'pull up', 'https://www.youtube.com/watch?v=eGo4IYlbE5g', ''),
  ('2f38ccd3-bd00-520f-81fb-d5743eda0504', '7ecf00f5-4bc0-5c4a-b0c3-13cf510c3418', 'Pullup Hold', 'pullup hold', 'https://www.youtube.com/watch?v=97g-9L1Yngg', ''),
  ('e2f0925d-c428-5a3e-bd2d-2fe1ccf4cfc6', '9390b5c9-65bf-543f-9e43-28139035b71b', 'Pulse Squat', 'pulse squat', 'https://www.youtube.com/watch?v=KFJfQl1RkB8', ''),
  ('c5ef2219-1ad8-5a32-94ae-a6c8b5b4b5e1', '0e53b872-cac6-53ce-880d-59c7c28b37f9', 'Pulsing Hindu Squat', 'pulsing hindu squat', 'https://www.youtube.com/watch?v=eURvDwNKxJI', ''),
  ('1630daa0-7c79-50f9-bc91-1015b77745cd', '491c2519-28a3-5d5d-bab3-8029acfc24f2', 'Pulsing Lunge', 'pulsing lunge', 'https://www.youtube.com/watch?v=YCX2HGd0nLQ', ''),
  ('1e6fcfcc-4d7a-514c-acc1-8bf700c26ef2', '921021b7-4ef7-5ea1-b735-803e8c39ead0', 'Pulsing Sumo Squat', 'pulsing sumo squat', 'https://www.youtube.com/watch?v=8etq84i3-3k', ''),
  ('aea18f5f-b798-5807-bbec-4aeba98dd8e1', 'e82c150a-000b-544e-8a33-663476ccae4e', 'Pushup Hold', 'pushup hold', 'https://www.youtube.com/watch?v=6uqI7pAmdy8', ''),
  ('1d7e95c1-63a7-501f-baf5-8fbaeafc8ac4', '4da824ad-c5b7-5997-8135-5d1385b09cf1', 'Pushup on Plates', 'pushup on plates', null, ''),
  ('3bf7200e-b342-5397-95fb-0a5c6a7466ce', 'b00e20b3-1685-5e87-84f3-78e98e016660', 'QL Stretch', 'ql stretch', null, ''),
  ('de99619d-4944-5a14-ae90-61792cc2b949', '27dcdddc-8a5e-526b-b51c-0643ed852b49', 'Quad Bias Leg Press', 'quad bias leg press', 'https://www.youtube.com/watch?v=IJp7-yd6pGM', ''),
  ('d480d2ab-7a60-59bf-944c-003a206547b0', '3d682b80-05bd-5ec5-8467-1039e8b201c4', 'Quad Squat on SquatMax', 'quad squat on squatmax', 'https://www.youtube.com/watch?v=yj3OolVkWvg', ''),
  ('d6340f32-f116-5c65-945b-db5d6800170c', '6927abba-648e-5e3e-bde3-ca5f3f02a4c8', 'Rack Deadlift', 'rack deadlift', 'https://www.youtube.com/watch?v=rqQtjbQC4N4', ''),
  ('82ebae25-5d0e-5f0b-a387-786cbe9ccf12', '492d26f9-5a96-54da-9c26-d69d7ad1da6e', 'Rapid Finger Tapping', 'rapid finger tapping', 'https://www.youtube.com/watch?v=1bee7cet8oo', ''),
  ('6154f27e-79a8-5336-a066-f6e355894819', 'd7485048-7f16-50b0-b6a2-f827b75d92d7', 'Reaching Lunge', 'reaching lunge', 'https://www.youtube.com/watch?v=kk7nbcqRKtU', 'Hold a support for balance. Hold the weight on your working-leg side and keep your opposite foot off the ground. Sit back and down to load your glute. Keep your knee over your heel and your hip slightly above knee height; do not drop below ninety degrees. Squeeze your glute to stand tall and straighten your hip.'),
  ('986d4904-3319-5ddc-8fea-28a1f14c720e', '075b4760-0a5a-58d9-be42-922257e16267', 'Reaching Situp', 'reaching situp', 'https://www.youtube.com/watch?v=CoqnNnlmiyw', ''),
  ('b99f575c-870b-530f-83bb-533d153dcf88', 'ffd3c1b1-520f-5f8e-a101-f2893cc5e6ea', 'Rear Foot Elevated Split Squat', 'rear foot elevated split squat', 'https://www.youtube.com/watch?v=kFJ2hqpelVo', ''),
  ('2ccc89d1-500b-557e-ba26-204c68c8fc50', '73adea80-9a75-5c32-8eab-a8e33e0b1984', 'Recumbent Bike', 'recumbent bike', null, ''),
  ('2ef934cd-d501-5bd4-bde4-f395336f65eb', 'eff6dda6-e604-52a6-a6a9-e071392207c9', 'Reverse Adductor Machine', 'reverse adductor machine', 'https://www.youtube.com/watch?v=U5xenwcgdzw', ''),
  ('e0a394d0-9b04-513b-a6d6-454a9affafd3', '18ef5f28-1830-5b22-a8e5-163c7b699b3f', 'Reverse Clamshell', 'reverse clamshell', 'https://www.youtube.com/watch?v=7uTR6bf-9PI', ''),
  ('d76bb50d-3adf-5177-a8e1-01c4ca902722', 'df595f1d-2685-52ec-8dd9-f7c5bc996558', 'Reverse Clamshell w/Block', 'reverse clamshell w/block', 'https://www.youtube.com/watch?v=EKXKq3k8Yog', ''),
  ('08271830-7e1a-56de-a862-e6b616e292e3', 'dc775381-094b-56a3-9efd-ad6fae992432', 'Reverse Deadmill', 'reverse deadmill', 'https://www.youtube.com/watch?v=BwaRNvSn_P0', 'Don''t turn on the treadmill. Face backwards and stick your butt against the handle on the console. Start walking backwards, start with small steps and increase stride if knees stay pain free.'),
  ('df9c7733-faf8-5420-8258-c97cb67963b3', 'd1c01993-8180-5368-8968-d3d4d977989a', 'Reverse Flutter Kicks', 'reverse flutter kicks', 'https://www.youtube.com/watch?v=n6t0-rCmBQo', 'Step 1: Lie facedown on floor. Your legs should be straight with your toes high off the floor with your head resting on your arms. 
Step 2: Squeeze your glutes and hamstrings. Straighten your legs until they are level with your hips. This is the starting position.
Step 3: Lift your left leg higher than your right leg.
Step 4: Lower your left leg as you lift the right one.
Step 5: Continue moving in this manner until you have completed the number of reps in your set.

To make this harder, add a band above knees, ankle weights or speed them up.'),
  ('7be78c1f-030c-5578-9541-419d1c9cb5ad', 'ce4780a7-7001-5f03-ba85-9f402c4f930b', 'Reverse Frog Pump', 'reverse frog pump', 'https://www.youtube.com/watch?v=6fQrtx8hNVQ', ''),
  ('ba7385d6-7b2d-5ccd-a4af-f52ec8d755ae', '068c5bc0-1d76-5b7a-b18e-dfb578d6433c', 'Reverse Grip Barbell Row', 'reverse grip barbell row', 'https://www.youtube.com/watch?v=3gdGSSgDby8', ''),
  ('8e217005-01d1-5f14-bf94-74d523ac9fc1', 'db19a8fa-6f2e-5307-aa35-deb6a6d4029b', 'Reverse Grip Bench', 'reverse grip bench', 'https://www.youtube.com/watch?v=VrgcYj1_FF4', ''),
  ('c58694ce-a61f-50c3-989c-7c202751cb01', 'ba8f3394-9308-5270-832c-403f79d6785e', 'Reverse Grip DB Floor Press', 'reverse grip db floor press', 'https://www.youtube.com/watch?v=ZrrazVvELY0', ''),
  ('29c32c46-304b-5ff3-aa8e-97e49b4d9281', '5c2c9361-897a-5cbd-9847-3d3ace686297', 'Reverse Grip DB Press', 'reverse grip db press', 'https://www.youtube.com/watch?v=g8OD0teBMb8', ''),
  ('e464695d-8cd6-5aaf-8c3a-e625154f514b', '1d8d7589-c72e-5679-9ea3-269ce169e576', 'Reverse Hack Squat', 'reverse hack squat', 'https://www.youtube.com/watch?v=CofLF2KEcoc', ''),
  ('ba8275c3-feff-56e0-9944-500c8d14bd2a', '0688a9cf-b0a1-5501-97ea-a573bf8c563d', 'Reverse Hyper on Bench', 'reverse hyper on bench', 'https://www.youtube.com/watch?v=CxnHZ3Oy3YQ', ''),
  ('da324223-3917-5633-b38f-b955854c68d9', 'b970a00c-d04d-551a-98bb-4ea6673eca7b', 'Reverse Hyper on Machine', 'reverse hyper on machine', 'https://www.youtube.com/watch?v=fjmG7VOG_3M', ''),
  ('e0c0966e-f996-5336-bde1-d4b7af699d72', 'd1a04716-e5fb-5160-8230-5ac2f8b78542', 'Reverse Hyperextension', 'reverse hyperextension', 'https://www.youtube.com/watch?v=IDBeGP34YVc', ''),
  ('30ddc4e8-7484-5bf3-89bf-c9eae5b479eb', '889bbe70-080b-554e-97f2-dc8ad45f393e', 'Reverse Leg Curl', 'reverse leg curl', 'https://www.youtube.com/watch?v=q6iYNlYI_aw', ''),
  ('e0eeba50-283e-5347-a6e3-b2aa5e10ae7e', '423c3420-d3c1-5687-8e9b-e15b7386a3ba', 'Reverse Lunge Kickback', 'reverse lunge kickback', 'https://www.youtube.com/watch?v=rkpvx4DuJJI', ''),
  ('af55cd84-858b-5097-9c24-bf617407839a', '7f3ae826-aa2c-5d6d-a3e4-293179f46e50', 'Reverse Lunge with Reach', 'reverse lunge with reach', 'https://www.youtube.com/watch?v=SOee8Lgzxus', ''),
  ('996c7e92-bf09-56d4-915a-100e89b56e2d', 'ffce0409-7a4e-57ed-8420-5235e9f3b106', 'Reverse Plank March', 'reverse plank march', 'https://www.youtube.com/watch?v=nkil6sz4AUs', ''),
  ('1b78cadf-ce08-5de6-abe5-692732bd83ec', 'df05ae68-4eae-5d4b-96d4-49412eea4657', 'Reverse Presses Egoscue', 'reverse presses egoscue', 'https://www.youtube.com/watch?v=RgoZC2FM5y0', 'Lie on your back with your legs up over a block or chair.
Relax your legs, back and stomach.
Place your arms in a bent position directly out from your shoulders.
Bend 90 degrees at the elbows, hands are in a fist pointed up toward the ceiling.
Now squeeze your shoulder blades down and together and then release.
Try to relax your stomach muscles and do NOT try just to push your elbows into the floor - focus on the squeezing and releasing of your shoulder blade muscles.
Repeat as directed on your menu.
Fun Facts
This exercise promotes shoulder girdle stability for thoracic extension. This Static Back position creates horizontal load between shoulder and pelvis, which contributes to thoracic extension by engaging the stabilizers and flexors of the hip. This position helps prevent compensation from occurring while performing other types of muscular work.'),
  ('ace2f9d3-5041-572a-8e97-78e1174e2d6c', 'ddca32d4-9f10-51e6-b82a-88a78146fcb8', 'Reverse Slider Slunge', 'reverse slider slunge', 'https://www.youtube.com/watch?v=efsG3fUzx1w', ''),
  ('066d02af-97ad-5993-9bdf-a61189747cb7', '15b6f869-5d97-55db-a2b4-1870f338bc62', 'Reverse Walking Lunge', 'reverse walking lunge', 'https://www.youtube.com/watch?v=3q2xdqmnJr0', ''),
  ('97a5f093-7598-5297-bcb1-28ee1afc1c18', '7e0a330d-e81e-576e-9cb8-adc3e55cb9fb', 'RFE Romanian Deadlift', 'rfe romanian deadlift', 'https://www.youtube.com/watch?v=4EfcQ27Zgew', ''),
  ('ac15095a-a052-5219-9851-71e40cd07a3d', 'cde0ebfd-01a9-58c7-9e39-24013b251968', 'RKC Plank', 'rkc plank', 'https://www.youtube.com/watch?v=0c1np4dV7ec', ''),
  ('8ddd87aa-4765-5167-b817-60574a62dee2', '96310194-0ea3-5e5d-80a5-0be1e8c5b6f2', 'Romanian Deadlift to Bentover Row', 'romanian deadlift to bentover row', 'https://www.youtube.com/watch?v=WtQ4ZX8J4CQ', ''),
  ('93dc7cb8-1b6d-5cf3-8db8-94b23f4ca277', 'a5a41c7a-9118-5b63-89a9-15dea74621e4', 'Rope Straight Arm Pulldowns', 'rope straight arm pulldowns', 'https://www.youtube.com/watch?v=CqsO1bQl9QI', ''),
  ('9fcb034d-2dfc-5c7c-b443-0723119f366b', '3c301e81-7d01-593c-9450-67c0fa34fb01', 'Rotary Hold', 'rotary hold', 'https://www.youtube.com/watch?v=xwoPR2_F6qc', ''),
  ('690e82f1-bc48-5e1d-808a-1e08e4774baa', '809d92c5-6542-55a2-a7a2-4daaddbedd7b', 'Rotating Grip Chest Press', 'rotating grip chest press', 'https://www.youtube.com/watch?v=2Z-yHUzj5Gw', ''),
  ('d09b647e-9479-5f0c-8b59-9a6b15de3934', '58b7a613-a59e-5d8f-af28-0762085f37bb', 'Runner''s Lunge', 'runner''s lunge', 'https://www.youtube.com/watch?v=yqgsm8wzcJw', ''),
  ('d14f2b02-cca9-5bc2-ab98-5a183b72756e', 'd1fbf24f-d7cb-5dfb-b1e9-04fefb4ed1e6', 'Runner''s Lunge w/Pushup', 'runner''s lunge w/pushup', 'https://www.youtube.com/watch?v=yNCrn423cH0', ''),
  ('fd8d07ab-1ff1-5706-96bb-99f6e2655675', '78122991-5734-5233-8038-1e0ef2c2852d', 'Running Pigeon', 'running pigeon', 'https://www.youtube.com/watch?v=tToLd176PrI', ''),
  ('5d7a4f20-7320-5e61-865d-31e4ba98cdbc', 'b09223cf-c4a9-50b0-aceb-d531a48bf003', 'Safety Bar Box Squats', 'safety bar box squats', 'https://www.youtube.com/watch?v=2bkidbmb8Tk', ''),
  ('09685709-92e2-53e4-a04d-317a82f19eaf', '5f9da31a-0fa2-5ef8-be5f-4637adb42fcd', 'Safety Bar Squat', 'safety bar squat', 'https://www.youtube.com/watch?v=CqN02EAAtc8', ''),
  ('d570a8b3-f1b2-53d8-b1d5-8f93f3c7ad80', '48e15ad5-ffec-5be5-b90d-86a360ccb709', 'Scap Punches - Lying Down', 'scap punches - lying down', 'https://www.youtube.com/watch?v=B3ByEdcBiuE', ''),
  ('b63c1df5-8944-5233-bed1-5984fcd6be67', '5334cb48-3341-51f8-959f-13b823047d7f', 'Scap Punches on Hands and Knees', 'scap punches on hands and knees', 'https://www.youtube.com/watch?v=XRSyChnKRIw', ''),
  ('18b9f228-09a2-5072-9aca-98b856db9e29', '88860b0d-9c17-5254-8a8b-73cbeec2d2b9', 'Scaption', 'scaption', 'https://www.youtube.com/watch?v=pDtt6b9NUSU', ''),
  ('525cfa20-bd4e-51ca-a1d4-e98d78089e43', '7ff688dc-4f78-5d23-8fdc-dd304aa174cb', 'Scapular Contractions', 'scapular contractions', 'https://www.youtube.com/watch?v=jCkdSLwgpEY', 'Stand with your feet pointing straight ahead and hip width apart.
Squeeze and release your shoulder blades together.
Back and down, NOT up and down.
Repeat as directed on your menu.
Fun Facts
This exercise promotes proper scapular position and thoracic extension.'),
  ('bb22e62c-ba5a-5f02-9bf4-e75300d01de6', 'a5693c87-d7c8-51e3-a439-d8539131bcac', 'Scissor Kicks', 'scissor kicks', 'https://www.youtube.com/watch?v=WoNCIBVLbgY', ''),
  ('8241b409-2d78-53ab-a0df-dfcc5b777e4b', '4aeed8ce-ffd6-59d1-a53a-16650fc1992a', 'Seated Bicep Curl', 'seated bicep curl', 'https://www.youtube.com/watch?v=tGok5vJmEc0', ''),
  ('fb954a36-2c9a-5c8a-b0ad-74e08eeb493f', '3bbd0329-9e6a-582d-beb6-642e2cb6c720', 'Seated DB Bentover Row', 'seated db bentover row', 'https://www.youtube.com/watch?v=8x5HqIuK28g', ''),
  ('e2df88e7-be48-53e2-bdca-b9d7eb0c2b96', '92a4af22-86f4-556f-b435-9ab970b5f913', 'Seated Good Morning', 'seated good morning', 'https://www.youtube.com/watch?v=cbZeFHwuq-c', ''),
  ('8d708425-49be-5252-9a30-57f3b952a3b8', '5be87fe7-bae0-570d-b13d-cb61facdbcd6', 'Seated Hammer Curl', 'seated hammer curl', 'https://www.youtube.com/watch?v=BbxA1QF3TxY', ''),
  ('f6cbc09c-dbfb-5c73-a2b4-7dcf3bc6d057', '54b6fcba-b207-5e60-804a-e80009be2a03', 'Seated Leg Kick', 'seated leg kick', 'https://www.youtube.com/watch?v=51bEgjrmVuw', ''),
  ('fe399ff3-2a99-5d62-905a-9ef053048ac7', '2a6f1c3d-079a-5e6e-998b-75bf40507fc4', 'Seated MB Spine Rotation', 'seated mb spine rotation', 'https://www.youtube.com/watch?v=u7CLszifMho', ''),
  ('20e3db86-407a-5074-bcbe-6ad2b554bf85', '1cc2b11f-0dfa-59a1-b89f-d038a51752ab', 'Seated Single Leg Hamstring Stretch', 'seated single leg hamstring stretch', 'https://www.youtube.com/watch?v=USWE5mCLIoE', ''),
  ('c75949e2-5888-54d4-a9f6-a11da7afff1c', '020573d6-650a-54b3-a148-95df6e5ef6f8', 'Seated Spinal Twist', 'seated spinal twist', 'https://www.youtube.com/watch?v=ciGK6HyYqV4', ''),
  ('b04348d6-0de3-5820-9598-767c379d3dfe', 'cf297c93-c824-5d54-a499-5a236b0bfd86', 'Seated Tricep Kickback', 'seated tricep kickback', 'https://www.youtube.com/watch?v=NbHAsXM_9BM', ''),
  ('b3b97db3-b5e2-51b9-a2a9-6cfc32b735dd', 'd6278d7f-c81e-5578-8d74-1415144c8acf', 'Seesaw DB Press', 'seesaw db press', 'https://www.youtube.com/watch?v=FC1dlMDsk0E', ''),
  ('2bc88bd0-660e-52e0-9897-22f14dc3ab7f', '8af3b774-0c8c-5603-b0d1-0e62e7060a2d', 'Segmented Eccentric Squat', 'segmented eccentric squat', 'https://www.youtube.com/watch?v=qyl95w2NfPw', ''),
  ('e416250b-a075-5b39-a633-dbd70618a483', 'f67d8de7-996a-59f9-906c-434eaa1c8d3e', 'Semi Sumo Deadlift', 'semi sumo deadlift', 'https://www.youtube.com/watch?v=AK3y1boSFwc', 'The semi sumo deadlift is where you place your feet slightly outside of shoulder-width distance, but not outside the hash-marks on the barbell. The starting hip position is usually slightly lower on the semi sumo deadlift when compared with the full sumo, and the hands are placed inside the shins.'),
  ('4f316e8a-6df5-5188-a131-9ef6299b3359', 'bc770ca1-b4ca-54d0-9292-fe60cb70d486', 'Serratus Wall Slide w/Foam Roller', 'serratus wall slide w/foam roller', 'https://www.youtube.com/watch?v=SXhb6ZFqsn0', ''),
  ('06ff86d0-25db-589b-b104-214a2b1863c6', 'e589dcf2-fc46-5293-bbd2-d45981ac2e60', 'Shotgun Cable Row', 'shotgun cable row', 'https://www.youtube.com/watch?v=OjtUzGBLtew', ''),
  ('ed779fd3-8fb9-56d5-a756-5fe8213e532f', '2ecf8821-5028-5cc6-9000-a140b11b5fd1', 'Shoulder A''s', 'shoulder a''s', 'https://www.youtube.com/watch?v=efRdJvZAWMA', ''),
  ('56e05055-a03f-5ccb-81d0-f64950196f22', '12c773ac-179e-55a5-8820-57d8f9f1bec4', 'Shoulder Drop Stretch and Strentgh', 'shoulder drop stretch and strentgh', 'https://www.youtube.com/watch?v=kB7GsWgWZAI', ''),
  ('bb2dcc59-681b-58a0-a086-90db3f468ef1', '135caba2-2893-541a-98a5-74f4d071e1c8', 'Shoulder Pulse', 'shoulder pulse', 'https://www.youtube.com/watch?v=iyZF4gmLaLs', ''),
  ('043f96d5-8280-5f1e-a404-eaebc1e7db55', 'a426fed3-f8bb-5085-aa3e-ee0f12124c40', 'Shuffle Wave', 'shuffle wave', 'https://www.youtube.com/watch?v=yqdv5L8IDks', ''),
  ('668f0d71-90b0-5695-9e07-67d927e8b48c', 'e2ab8a78-73bb-5f49-ba1a-54a5dcc8292a', 'Shuttle Run', 'shuttle run', 'https://www.youtube.com/watch?v=Nns35rbgMNo', ''),
  ('35b7b5e0-45a4-54cb-a459-6db5bc0d18b7', '3e5808f5-fa87-5e71-b4be-61f30bf17aea', 'Side Angle Pose', 'side angle pose', 'https://www.youtube.com/watch?v=giYwBNN52XI', ''),
  ('5ae1dde5-dfcb-5dec-9241-5aab980c2863', '048ecb69-4e0f-522b-98b8-b2b4b991e3d6', 'Side Hip Raise', 'side hip raise', 'https://www.youtube.com/watch?v=rorFwJ0h2e4', ''),
  ('0bd67039-8264-5952-9504-142f1efb7c88', 'efcc1e8e-6a31-5cf1-bc36-2ac651084d89', 'Side Kick', 'side kick', 'https://www.youtube.com/watch?v=isfOg50BElc', ''),
  ('64627c25-99f7-5186-95c1-58f19c760d81', '023282e8-758d-5284-9b81-f473861ef5d0', 'Side Lying Bent Leg Abduction', 'side lying bent leg abduction', 'https://www.youtube.com/watch?v=jpxdm8SJ5wM', ''),
  ('cda97cf0-d711-58b1-8f3b-c8841f9938d1', '8cdd2c3e-b487-5f11-a448-b767b15e3c1a', 'Side Lying Leg Kick', 'side lying leg kick', 'https://www.youtube.com/watch?v=SlsghPXHxso', ''),
  ('c3323c9c-a52a-58a8-9b45-a7fff63280bf', 'd5c8731f-932f-5163-89ed-dfdc047268e3', 'Side Lying Tricep Press', 'side lying tricep press', 'https://www.youtube.com/watch?v=pSzvBZRVtvg', ''),
  ('4065efb7-f775-5c99-ba1d-46098728ab54', 'fcf08bfc-006b-56b0-9ed9-c4dd0a2081bc', 'Side Plank Clam Raise', 'side plank clam raise', 'https://www.youtube.com/watch?v=j7rt6kf5ijE', ''),
  ('ec8e2c07-b546-5293-88e1-1ce7bc87098c', '47fa50ec-5612-510d-a33b-34a7daba4443', 'Side Plank Hip Thrust', 'side plank hip thrust', 'https://www.youtube.com/watch?v=CnUrI9hDiM4', ''),
  ('64017d9a-7524-5573-a278-628e956c7ff7', '986eb504-5b29-5ad8-9816-856a3e8eab6e', 'Side Plank Lateral Raise', 'side plank lateral raise', 'https://www.youtube.com/watch?v=hkdBAmUtLqU', ''),
  ('abaf6cab-03bd-5632-9f8c-e2bd669d4d42', '428e972f-2f91-5a0f-b2ea-e704f345f990', 'Side Plank Leg Lift', 'side plank leg lift', 'https://www.youtube.com/watch?v=ZZkgopVBPMg', ''),
  ('98ce8590-8b21-5476-bcca-4c6d9f14bece', '24ab2d67-a971-5947-932f-ca53a1ba6ab1', 'Single Arm Cable Lateral Raise', 'single arm cable lateral raise', 'https://www.youtube.com/watch?v=Lf6jemmgwko', ''),
  ('b2c9d638-9312-5264-a4df-5b44331531dc', '45403ebf-c732-53e6-bd13-e0f05ccdc351', 'Single Arm DB Overhead Hold', 'single arm db overhead hold', 'https://www.youtube.com/watch?v=Vbmxic6B9cE', ''),
  ('1338e707-d52e-5168-95a2-c901039091b4', '1c0a0913-981f-5b6d-a0dd-3e51553d49e3', 'Single Arm High Cable Curl', 'single arm high cable curl', 'https://www.youtube.com/watch?v=FGV8UOe3T3o', ''),
  ('4bab13d5-c8ba-52ef-a34d-5d9e4950fca6', '6509e729-b068-5436-a16f-e3e2c948290d', 'Single Arm Rear Delt Raise', 'single arm rear delt raise', 'https://www.youtube.com/watch?v=RuSfPEZyWOU', ''),
  ('415d29a0-9fa5-5246-ad8a-5218d077cd2f', '574d4901-16b7-5619-a5f5-0bdd731a947a', 'Single Arm Squat Press', 'single arm squat press', 'https://www.youtube.com/watch?v=vSpHjWKzKoA', ''),
  ('e2e1e4d4-4410-55cc-bee3-64604f150d54', '3917cfab-f94c-5ad2-8b74-26b8984948f0', 'Single Leg 2 Way Back Extension', 'single leg 2 way back extension', 'https://www.youtube.com/watch?v=BCwM-5Wn6Xg', 'Alternate legs, forward to back for allotted reps and then side ways for allotted reps'),
  ('d3f155a7-4c24-5e1f-8380-8ad6c7a19afb', '76525d48-9691-55ac-8748-f066fbd0ba82', 'Single leg balance with 4 way toe tap', 'single leg balance with 4 way toe tap', 'https://www.youtube.com/watch?v=hs1T9EAi1BM', ''),
  ('98a18fa0-a7d4-5fd5-a226-7fbf5e17b509', '4bd1312c-ffc0-541e-a619-fda05c8bf97f', 'Single Leg Balance with Ball Toss', 'single leg balance with ball toss', 'https://www.youtube.com/watch?v=4-My5_tTQ7Y', ''),
  ('7068d6bd-5e5e-5f1a-8b58-31e84f9daf5f', 'b07ef030-fc11-5276-ab35-987ffd1b8a74', 'Single Leg Banded Glute Bridge', 'single leg banded glute bridge', 'https://www.youtube.com/watch?v=1Wb5UOJFD6U', ''),
  ('90cf9b2b-c946-54e2-adb4-c897680c65de', 'c5074a52-1112-5e1f-b9b9-a49f1b879afb', 'Single Leg Box Jump', 'single leg box jump', 'https://www.youtube.com/watch?v=mhoxSr6Z_LI', ''),
  ('8a35ac25-cc88-5d54-87c8-3eed2db82dcc', 'b24b3088-b3e3-5d97-9bef-83b93c1c2c91', 'Single Leg Box Squat', 'single leg box squat', 'https://www.youtube.com/watch?v=uJ4eA2wUXdw', ''),
  ('bbc63dc6-8fad-558a-80bd-8ceee1d73f13', 'd6bf9368-3eae-5aaf-a41b-438686551896', 'Single Leg Bridge w/Ball Squeeze', 'single leg bridge w/ball squeeze', 'https://www.youtube.com/watch?v=z4igpNfc9F8', ''),
  ('131f43de-1526-515b-a318-1899637a32a4', '76a73c8a-6512-5e57-94c3-d44bae73649c', 'Single Leg Cable Romanian Deadlift', 'single leg cable romanian deadlift', 'https://www.youtube.com/watch?v=vxUHrPxlbQs', ''),
  ('59877905-7da6-5b08-8233-619d2f46b33b', 'dfd7a985-bae3-5359-be9f-5ab111e76ffe', 'Single Leg Calf Raise Hold', 'single leg calf raise hold', 'https://www.youtube.com/watch?v=ZZ-FXkyag4A', ''),
  ('a145516f-7590-5284-afd6-7d3e68194caa', '2983a68b-7939-55cc-9c1b-1e9d4a3025a5', 'Single Leg Crossbody Wall Romanian Deadlift', 'single leg crossbody wall romanian deadlift', 'https://www.youtube.com/watch?v=_Q1avMC-FqQ', ''),
  ('1affa069-eed8-5c90-9528-3249f283dced', '45b5d155-1917-52db-8ec4-ccc3dff4d012', 'Single Leg Depth Drop to Lateral Bound', 'single leg depth drop to lateral bound', 'https://www.youtube.com/watch?v=T4_Z7eVrQT0', ''),
  ('c4a810dd-9fbb-5d39-ad3c-ba4b18e76530', '4add771b-c615-5049-b2c1-833943f2c098', 'Single Leg Foot Elevated Hip Thrust', 'single leg foot elevated hip thrust', 'https://www.youtube.com/watch?v=KKAPG_5GwUs', ''),
  ('1de4dc48-e0b2-53e9-b2bc-a965953e90a8', '514fb908-97bd-5220-8ebc-bc2352524351', 'Single Leg Front Raise', 'single leg front raise', 'https://www.youtube.com/watch?v=rvcacYjmfXY', ''),
  ('79496f3b-dcdc-54ab-b55c-c76de8a5eab6', 'b5ad1923-e30a-5845-b8c2-ce9ff2327517', 'Single Leg Glute Bridge on BOSU', 'single leg glute bridge on bosu', 'https://www.youtube.com/watch?v=ATWk7ZXeJO8', ''),
  ('c4e1580f-ca21-565f-9328-85b2f19d9de2', '2f59fd19-9914-56e6-8044-423438f36c87', 'Single Leg Hip Thrust', 'single leg hip thrust', 'https://www.youtube.com/watch?v=r8oLCReBDgc', ''),
  ('ed5c6865-1e76-5784-9a75-a8f888973217', '2207bc8f-20c1-5e75-9577-4a2d73597e00', 'Single Leg Hip Thruster with Barbell', 'single leg hip thruster with barbell', 'https://www.youtube.com/watch?v=C2SCkVk4Atc', '• You''ll need a landmine unit, barbell, and most likely a foam pad or squat bar pad. Choose a bench or step with a height that works well for you and your regular bilateral hip thrusts.

• Once you''ve loaded the bar, rest your back up against the bench and set your feet in position. As a general rule of thumb, place your feet in such a way that at the top of the landmine hip thrust your shins are perpendicular to the floor. This can vary a little, so feel free to position where you feel''s good.

• You have the option to place a squat bar pad on the end of the Olympic bar. This tends to work okay as long as it doesn''t slip off, since it won''t fasten up properly due to the thickness of the bar. 

• The bar should roll on where the end is approximately over your pubic area, or very slightly to the side of the landmine. It should sit in your hip comfortably. If you DON''T get this right, you''ll have a pretty angry pubic symphysis afterwards.

• Raise one leg off the floor, brace your abs, tuck your pelvis, tuck your chin, and drive through your heel to raise your hips. Focus on getting full hip extension while posteriorly tilting your pelvis. 

• Lower the landmine back to the start position, then rinse and repeat for desired reps. You''re better off doing all your sets on one leg before switching over to save some time.'),
  ('b4270628-34da-5d10-8f6a-7c343c658f7f', '29802be1-bbc1-59a4-8225-c4db046b8de1', 'Single Leg Hyperextension', 'single leg hyperextension', 'https://www.youtube.com/watch?v=KUpwKLV-9pY', ''),
  ('aaca1b2f-ef9f-522d-92cd-d55e646feeb2', '85e6d020-a3b0-5cc6-87c2-ad9080ce1c62', 'Single Leg Machine Hip Abduction', 'single leg machine hip abduction', 'https://www.youtube.com/watch?v=Vz1GRwGS2nc', ''),
  ('a86baaac-9ea9-58f7-a588-031aa598dca0', 'dab19105-f8c3-5a3d-bbc5-afa0896d39f9', 'Single Leg Quad Foam Roll', 'single leg quad foam roll', 'https://www.youtube.com/watch?v=asgAWqwC67c', ''),
  ('1d2eff65-f015-570b-846a-cd8e8054cd50', '199659f9-f3ea-5ce1-be71-b6b6e58c59ef', 'Single Leg RDL Iso Hold', 'single leg rdl iso hold', 'https://www.youtube.com/watch?v=tNqneJzvOso', ''),
  ('5d368743-f535-5c92-97da-2aeaad6bbdf3', '2ccddacb-602c-5b90-9740-a069f6c925a0', 'Single Leg Romanian Deadlift w/Adduction', 'single leg romanian deadlift w/adduction', 'https://www.youtube.com/watch?v=oEPSN9sMytc', ''),
  ('1eef1c82-fcb5-5c7b-8742-6bbfe2222b45', '348df2df-3437-5a73-bc1e-9b375955e9e6', 'Single Leg Side Press', 'single leg side press', 'https://www.youtube.com/watch?v=JvvrBu3lKpk', ''),
  ('0b794cca-2103-5096-bab3-2c8b16b1d18c', '96cf57f3-56e2-5b62-9577-142dde3c5c0f', 'Single Leg Staggered Cable Deadlift', 'single leg staggered cable deadlift', 'https://www.youtube.com/watch?v=9_r6LwN3fEc', ''),
  ('36a5fa96-a747-548e-a4e2-17702969517d', '0762df8d-9b37-57c2-a700-512ddd72256a', 'Single Leg Straight Leg Glute Bridge', 'single leg straight leg glute bridge', 'https://www.youtube.com/watch?v=jVhKYcm7v5U', ''),
  ('3f0c314e-b556-54fa-bb1d-ea2909d544c6', 'caaf7f0d-ebf6-578f-bfc4-1648655c7938', 'Single Leg Toe Elevated Staggered Romanian Deadlift', 'single leg toe elevated staggered romanian deadlift', 'https://www.youtube.com/watch?v=x-eTC2YIW6A', ''),
  ('1ae0f229-573f-51c9-b8a7-00f532eed1b9', 'fa7bd5d8-d623-5ad7-8cd8-4f916866366e', 'Single Leg Wall Bridge', 'single leg wall bridge', 'https://www.youtube.com/watch?v=00Q3RR7AIVs', ''),
  ('d91ef6b4-1503-5d18-a30f-e7fb22c390d8', '52087103-781a-58bb-8e8f-c38879cf3167', 'Single Leg Wall Romanian Deadlift', 'single leg wall romanian deadlift', 'https://www.youtube.com/watch?v=KWqs0gLrGBc', ''),
  ('043d8f5c-de43-5f6c-b1fe-7832a4093d3c', '89f783db-9c83-5485-9706-3f4269ec4003', 'Single-Leg Bridge with Adductor Pressure', 'single-leg bridge with adductor pressure', 'https://www.youtube.com/watch?v=bHKT8We5PO8', 'How to Perform:

1. Lie on your back with your knees bent and feet flat on the floor, hip-width apart.


2. Place a foam roller against a wall and align it with your working knee.


3. Lift one foot off the floor, keeping the knee bent at about 90 degrees. Press the inside of your raised knee firmly against the foam roller to engage the adductors.


4. Drive through your grounded heel to lift your hips, forming a straight line from your shoulders to your knees. Squeeze your glutes at the top.


5. Hold for a moment, then lower your hips back down with control.


6. Repeat for the desired reps, then switch legs.

This exercise targets the glutes, hamstrings, and adductors while enhancing core and hip stability.

Coaching Tips:

Keep the pressure against the foam roller consistent to maintain adductor activation.

Avoid arching your lower back—engage your core to keep your pelvis neutral.

Perform slow, controlled reps to maximize muscle engagement.


This move is excellent for building unilateral glute strength while reinforcing hip and knee stability.'),
  ('aaac4388-150d-5ae7-b456-be3cb5e1d6c0', 'ffead914-5737-59a1-b7f6-c2f1af6ca0d7', 'Sissy Squat - 3 Position', 'sissy squat - 3 position', 'https://www.youtube.com/watch?v=0QtER90nlyQ', ''),
  ('4150e511-8841-5eb5-8908-6622d0e72d15', 'a50ccfdd-3aaa-5e16-bebc-71b53d418196', 'Sissy Squat/Sissy Pad', 'sissy squat/sissy pad', 'https://www.youtube.com/watch?v=mz4A_HTSy60', ''),
  ('d8241e04-b383-5c14-bee6-d2bf5fccaf59', '4ae6e476-3a9d-5c4e-baa9-6185125a35a7', 'Sit Back + Abduction', 'sit back + abduction', null, ''),
  ('f9edd624-750d-5464-bbe6-44f31912ea5e', 'ada94988-7e4c-5429-b300-1ce2ccd3af6c', 'Sitting Floor', 'sitting floor', 'https://video.trainerize.com/videos/23981978/0c6cc1fc-e3b1-4f44-896b-bfae221e5bc2/HD.mp4', 'Sit against a wall with your legs straight out in front of you.
Your buttocks and upper back should be against the wall the entire time.
Squeeze your shoulder blades together and hold.
Do not lift the shoulders; only squeeze them back and down.
Tighten the thighs and flex the feet back so that your toes are pointing back toward you.
The keys are to keep your blades pulled together, your thighs tight and your feet flexed back.
Hold as directed on your menu.
Fun Facts
This exercise promotes thoracic extension while limiting the rotation ability of the lower load joints.'),
  ('c624bfd3-7b90-515e-8a52-bc8cc2479a78', 'efaedb9e-d3b4-59f2-b25c-2d3e419500e7', 'Sitting Heel Raises', 'sitting heel raises', 'https://www.youtube.com/watch?v=sIg_WbxoZ2A', 'Sit in the middle of a chair with your feet pointed straight ahead, 4-6 inches apart.
Roll your hips forward to place an arch in your low back and hold throughout the exercise.
Lift your heels off the floor using your front hip muscles to generate the movement and then lower them back to the floor.
Repeat as directed on your menu.
Fun Facts
The exercise promotes bilateral primary hip flexion demand to transfer workload from lumbar spine to muscle of the hip and pelvis.'),
  ('71edf69a-2e5b-5c96-8d08-d10ba4db38fb', '346f9659-9fe2-5c15-91cf-8f1ef66e0e77', 'Sitting Knee Pillow Squeezes', 'sitting knee pillow squeezes', 'https://www.youtube.com/watch?v=OcgiPd8yHhI', 'Sit in a chair with a pillow between your knees and your pelvis rolled forward to place an arch in your lower back.
Keep your feet pointed straight ahead and your upper body relaxed.
Squeeze and release the pillow between your knees and remember to keep the arch in your low back. Remember to keep your feet pointed straight ahead.'),
  ('a171e38d-30b3-5a06-8efd-22bef1bc7826', '090cbf8a-683b-50b9-a212-924a3f398a56', 'Sitting Scapular Contractions', 'sitting scapular contractions', 'https://www.youtube.com/watch?v=DZdZOV06Mzc', ''),
  ('1c370813-9c90-5045-92d5-90e6b1df6627', '15b9be4d-6cf4-5916-a111-85603a973f76', 'Situp Stand Up', 'situp stand up', 'https://www.youtube.com/watch?v=panVpr1Dz68', ''),
  ('f85e4df6-c5eb-52da-b712-6fcacd1cc927', '15c2a627-9288-5392-ab8c-d470e40e6ebd', 'Skater Toe Taps', 'skater toe taps', 'https://www.youtube.com/watch?v=4YIPbpOiCj8', ''),
  ('af0080d9-ea33-59bc-b45e-fb2bad96a457', '887574e0-673d-5341-adf1-373417785640', 'Ski Jump', 'ski jump', 'https://www.youtube.com/watch?v=yk7yXdzabxY', ''),
  ('691c5c02-6f1d-57d4-afe6-dd72f7364080', '12789390-d3f0-511b-b1a1-4b607c86d0bb', 'SL Psoas Glute Bridge', 'sl psoas glute bridge', 'https://www.youtube.com/watch?v=VhemmSqyGmI', ''),
  ('da7ce4ac-bc34-5f93-8a39-65c2efeb6f5c', '5ded074b-ebb4-59be-8b3c-ceb07b69376b', 'SL RDL Weight Transfer', 'sl rdl weight transfer', 'https://www.youtube.com/watch?v=RNLzygg7H4g', ''),
  ('10d4b41c-35bc-5451-b235-a89d50202485', '158f5644-64fe-544f-b7dc-0283696cb17f', 'SL Reverse Glute Kickback', 'sl reverse glute kickback', 'https://www.youtube.com/watch?v=GwpS_jv65K8', ''),
  ('b6aba9e8-7718-5bfb-ba62-97ad885a06da', '8c9792a4-2e96-5770-b995-a5df5ec7d58b', 'SL step up reverse hack squat', 'sl step up reverse hack squat', null, ''),
  ('31ec9b03-0d0c-5bda-83c1-fb7783ce383a', '1f377685-61f1-583e-aa1a-0b570fc64609', 'Slant Board  Step Down', 'slant board  step down', 'https://www.youtube.com/watch?v=4FEESfmgZ3k', ''),
  ('359d420c-6dfa-5194-8da7-517bdd42e18d', 'e9187798-de8a-58df-8c3e-cba591e7ec1b', 'Slant Board Split Squat', 'slant board split squat', 'https://www.youtube.com/watch?v=5c8Ex2rHUk0', ''),
  ('ff2feb4b-1e6c-5d4b-ae59-650102dff560', '06d3574b-e450-5615-a424-5d3fa163229c', 'Slant Board Squat', 'slant board squat', 'https://www.youtube.com/watch?v=0wxAxPNCpes', ''),
  ('bd122763-039c-5aab-8618-c9c3402273a5', '9b20ce74-9154-52ba-82a1-f7d7d7450f7c', 'Slant Board Stretch', 'slant board stretch', 'https://www.youtube.com/watch?v=7xNxXbv-s5M', 'Have your patient/client place a slant board, flat side up half foam roll, or OPTP slants in front of a machine, railing, or doorway that they can hold to keep from falling backward.
Have your patient/client place both feet on the slant, with their feet turned inward so that their 5th metatarsal points straight ahead with a slightly wider than hip-width stance.
Instruct your patient to hold onto the object in front of them and allow their heels to sink into the slant or floor. (Ensure that your patient or client keeps their heels firmly planted on the slant or slightly behind the slant on the ground through the duration of the stretch). This may require your patient/client to lean back a bit.
Have your patient/client squeeze their glutes (extend their hip), squeeze their quads (extend their knee), and drive their heels into the floor (dorsiflex).
Note: The combination of turning the foot in and leaning away (tibia on foot inversion), with external rotation of the lower extremity (locking the knee and squeezing the glute), results in inversion of the ankle. This preferentially lengthens the lateral gastrocnemius, fibularis muscles, and lateral fibers of the soleus. Further, it reduces the likelihood that pronation and eversion will be reinforced during the stretch.
Your patient/client can lean forward if the above steps are not sufficient to feel mild discomfort.
Hold this stretch and wait for the discomfort to subside or for a “release” (generally 30 – 120 seconds).
Move deeper into the stretch or move on to the next muscle to be stretched.
Common Mistakes:
Pay careful attention to the position of the feet. Often, the patient/client will start to turn the feet out and pronate as they lean into the wall.
Do not allow the heel to rise off the floor. Trying to stretch the calf with the heel off the floor, not only reduces dorsiflexion but increases activity in the calf complex reducing the likelihood of getting a release.
Common Sign implying a Need for Mobilization:
Patients/clients may complain that they cannot feel the stretch no matter how hard they try, or that this stretch results in a "pinchy" feeling in the front of the ankle. Clinically, this has been a strong indicator that ankle mobilization may be beneficial prior to stretching'),
  ('ffa024ce-9a37-5d73-8bd6-16457c0e5820', '6b11bc5c-d4c5-5aa9-acc7-4ecb889894f4', 'Slider Lateral Lunge', 'slider lateral lunge', 'https://www.youtube.com/watch?v=AIJyt2Hw1bg', ''),
  ('d008eb94-d108-5649-85ed-b2a63ad2a3d3', '36ff1757-27b3-5517-9e53-f03d3b647e62', 'Soleus Isometric Hold', 'soleus isometric hold', 'https://www.youtube.com/watch?v=ysSo1ro7n30', ''),
  ('9f5fb341-44cf-5f90-9e4c-414752cc7d87', '94ddb1f7-88d6-53a9-9097-4d91ddbf86c9', 'somersault squat', 'somersault squat', null, ''),
  ('b5a28506-4269-5b7b-9841-18a95358c1d9', 'f7e57557-8d84-542d-8d25-b8f20d5e0c10', 'Spa Day', 'spa day', null, 'Pamper Yourself'),
  ('84b82d6e-ff4d-5663-8eab-58c357f84c29', '2433759e-2a66-55f0-a968-2954d86e1175', 'Spanish Squat', 'spanish squat', 'https://www.youtube.com/watch?v=YiloyW-QDig', ''),
  ('66c19824-dda0-5678-9a4d-56579486ace9', '79f0bc94-4050-598f-8fe8-360d7bf46547', 'Spanish Squat Iso Hold', 'spanish squat iso hold', 'https://www.youtube.com/watch?v=oxg_vd5YrkM', ''),
  ('0abd5831-ec0f-5030-8f8e-489e5f1dfd5e', '27e2120a-32ad-509c-8766-c92a8b0e3690', 'Speed Squat', 'speed squat', 'https://www.youtube.com/watch?v=lWEBiB42FZ8', ''),
  ('5b7915ad-b36f-512e-8686-8b5cb555951e', 'e21044b9-d8af-56de-b4d6-3a72d2d94331', 'Spicy Burpee', 'spicy burpee', 'https://www.youtube.com/watch?v=eNQJtfdQwFI', ''),
  ('25989770-af99-5c13-b9e3-431d95a4efda', '7fcde712-2775-57d1-b57c-100dbf8cecb5', 'Spider Curls', 'spider curls', 'https://www.youtube.com/watch?v=nvufDW-MSQk', ''),
  ('52462034-9768-5dab-9a38-f2b05de625b1', '980b1c02-8a4f-50c7-b029-c6b6fce4a65b', 'Spin Bike', 'spin bike', null, ''),
  ('f91eb88c-8d7e-5e76-98e6-486c52086490', '60ae75f8-e3db-54d1-8807-45cc84206130', 'Split Jump', 'split jump', 'https://www.youtube.com/watch?v=wuKx0PvW37w', ''),
  ('e5666d6b-c7e2-5bef-b9de-a8b4272043ac', '80e1dc24-2f54-58bc-8bb3-af98afc46111', 'Split Squat Iso Hold with Heel Raise', 'split squat iso hold with heel raise', 'https://www.youtube.com/watch?v=optlQhexsxg', ''),
  ('b8b2f06d-8bcc-5d25-b1ff-d35b7ec9301e', 'a2967936-15c8-514c-ac81-e242c725cb62', 'Split Stance Hold', 'split stance hold', 'https://www.youtube.com/watch?v=Y11bomXm9Zc', ''),
  ('ecd84373-04e3-5da8-aab8-c0eeaf891a6d', 'b010ecc8-bffd-5fdf-bc3d-a501c1495368', 'SPOTO Press', 'spoto press', 'https://www.youtube.com/watch?v=Ggw9I2_eWGc', ''),
  ('e8a7972f-5525-5ae2-b96f-d86ee618732d', '792d3928-ca18-5370-adba-cf2913d712b8', 'Spread Eagle Banded Reverse Hyper Ext', 'spread eagle banded reverse hyper ext', 'https://www.youtube.com/watch?v=nEtLiQvTj9Y', ''),
  ('fc1fa57a-a675-544e-8fb2-171e4677c735', '04e38c02-d73e-5e9c-8ca6-4ec24d4b597d', 'Squat Glute Kickback', 'squat glute kickback', 'https://www.youtube.com/watch?v=qTMM98FWRPU', 'You are just adding on to the basic squat and alternate kicking back.. A kick back is pretty much what it sounds like, a kick back. You''re just going to kick your leg back focusing on squeezing and tightening your butt. So we''re going to add that little push of your leg back, squeezing that butt, to that squat.

First, again, squat. The feet are a little wider than shoulder width apart. You squat down. Push those hips all the way back. You stand it up, and as you stand up you''re going to transfer your weight to one leg so that you can use the other leg to kick back'),
  ('ed726184-d915-5dfa-8dc5-2e3b1f8567e7', 'cd432ed5-1993-5b5f-a37e-ebc633576a6e', 'Squat Hold', 'squat hold', 'https://www.youtube.com/watch?v=YCk7a1Zfsvw', ''),
  ('3cd3801f-27be-5780-8365-c092aa09cd79', 'd3c02404-770b-5f00-9fa0-7578f61c33db', 'Squat Jack Floor Taps', 'squat jack floor taps', 'https://www.youtube.com/watch?v=sV6unwBjuX0', ''),
  ('6eb35ea2-30cf-5038-9e75-5e17a62cd65d', '1a2ea2ef-d074-5845-b6c7-51c8ae18bbf5', 'Squat Machine Calf Raise', 'squat machine calf raise', 'https://www.youtube.com/watch?v=LUOOczEGpQs', ''),
  ('a2a9dd00-782e-5e7f-8933-3a6249be6023', '25d93a3b-1805-50d5-85e3-8f42c28a60aa', 'Squat Machine Squat', 'squat machine squat', 'https://www.youtube.com/watch?v=LUOOczEGpQs', ''),
  ('8c958614-d32b-5840-82b4-fc6e9458619f', '76d2faff-7a6f-5306-86d2-eceef9fafc32', 'Squat Med Ball Toss', 'squat med ball toss', 'https://www.youtube.com/watch?v=ENRG__Cr9yU', ''),
  ('5bc9c7a7-4c78-5917-9f4d-39cc3d91d22d', 'fe6e80b9-b856-57b0-906c-976a3c4763a0', 'Squat Press', 'squat press', 'https://www.youtube.com/watch?v=y29Cs067sD8', ''),
  ('920686de-7cdf-52c8-9925-8ca71b461ae0', 'd9134f49-c36d-58c7-8604-f9aa2eb736e3', 'Squat Reverse Lunge Complex', 'squat reverse lunge complex', 'https://www.youtube.com/watch?v=k5q3xHrEIl4', ''),
  ('471b992e-6b59-578d-b9d3-15107382c6a4', '4ed282ee-949e-55a5-90e1-3956eeb553e1', 'Squat Rock', 'squat rock', 'https://www.youtube.com/watch?v=pwlx7xucfMw', ''),
  ('6181e304-fc78-5f53-9945-1b40661a60bf', '6205b534-c6dd-5bd4-b9a4-99a337aacb1e', 'Squat to Ball', 'squat to ball', 'https://www.youtube.com/watch?v=GgJu60TOwFk', 'Use a weight if these are easy'),
  ('fb460e9f-f457-5d6e-b189-ab7a0f15d2ff', '3dbe0384-c621-5a20-b3f3-e8cb8ad9bdca', 'Squat to Lateral Leg Lift', 'squat to lateral leg lift', 'https://www.youtube.com/watch?v=P-RE1h9yHVg', ''),
  ('ee4dd335-6aed-5ef3-8f11-3950bc329ca1', '055b11d5-002c-57fc-be73-2424b9ac8fa0', 'Squat Tuck Jump', 'squat tuck jump', 'https://www.youtube.com/watch?v=z6Aju1_jpDE', ''),
  ('699dd884-3ca9-5b5c-9fdf-70341c36d6ca', '41030f6c-d224-5697-a2b5-c3eb81b30704', 'SquatMax MD - Glute dominant', 'squatmax md - glute dominant', 'https://www.youtube.com/watch?v=Oxm-Bn4QuNc', ''),
  ('5cee4d62-7d47-5497-9384-f94faca09a3d', 'e41c4319-37d7-557b-8e23-1f469dfe4ae0', 'Stability Ball Band Squat', 'stability ball band squat', 'https://www.youtube.com/watch?v=NNj7MZ4FZbQ', 'Use a Hip Circle or Mini Band. Pretend you have a piece of paper under your feet and pretend you are trying to split the paper in half with your feet without lifting your feet off of the ground. This will make you glutes fire.'),
  ('30d1e7a1-dfc5-5c6b-a0f1-1d2be89cb382', '7e170e93-ec5d-58bf-ab82-b454bca04f43', 'Stability Ball Squat', 'stability ball squat', 'https://www.youtube.com/watch?v=dxWQgMpEFjs', ''),
  ('4cb98bff-a5bb-5106-8c41-5e3e443350ee', '6d5d0f61-7d39-5875-a34a-9ad62b578ae6', 'Stability Ball Stir the Pot', 'stability ball stir the pot', 'https://www.youtube.com/watch?v=IfOtFv6zz8I', ''),
  ('f928eb72-8d6b-5d54-89c6-41fafa69a502', '477b8802-e940-567b-b533-b35914ec76d4', 'Stability Ball Transfer', 'stability ball transfer', 'https://www.youtube.com/watch?v=UsAWFENWNEU', ''),
  ('eb71b7ca-9a87-5f90-a8e1-149080366af3', '6a07c4da-8407-519d-b72a-8668f76fe844', 'Staggered DL w/Superband', 'staggered dl w/superband', 'https://www.youtube.com/watch?v=wsbd6XtHb7k', ''),
  ('f7c549ca-b776-56fe-933a-68f1f68082be', '9e5f1722-5acc-587e-9505-903f97c3e500', 'Staggered Stance RDL', 'staggered stance rdl', 'https://www.youtube.com/watch?v=3twHCRkKxDU', ''),
  ('253a4115-5815-53f1-a0da-aac8ed9cb25d', 'bb0740f3-b1d8-5111-9310-4844a0f6a62b', 'Stair Climber with Band', 'stair climber with band', 'https://www.youtube.com/watch?v=fFqJLABS0jo', ''),
  ('447c2254-5d1c-59dd-9af4-abc3a7beb324', '2d7cb545-53ab-5886-8e94-c2c055a88a5a', 'Stair Run Test', 'stair run test', null, 'Run the stairs 3 times at the Captial one building with gear. Track your time.'),
  ('2af8dccc-16af-5d35-80c8-b6075da74947', '48929b3e-97e9-54bc-b761-15c9879bce40', 'Standing Back Leg Circles', 'standing back leg circles', 'https://www.youtube.com/watch?v=lEfXNvBsGwE', ''),
  ('fee9e7e7-d59e-5a44-976b-a4e350b03d35', '35fafe4d-3411-5355-8bf9-12af310e5cf2', 'Standing Banded Hip Thrust', 'standing banded hip thrust', 'https://www.youtube.com/watch?v=x1A0Y2ZaKTA', ''),
  ('bbfa55db-a5db-5264-9093-c72de4acc681', 'bf0ac5d4-01bd-5c28-89d9-da9879c7af4d', 'Standing Cable Incline Chest Press', 'standing cable incline chest press', 'https://www.youtube.com/watch?v=bj3q1FEFSi0', ''),
  ('b85527c7-b88a-5470-959d-65e06d19482a', 'ed17d656-8ccf-59d3-bf27-b34a3c7df964', 'Standing Cable Leg Curl', 'standing cable leg curl', 'https://www.youtube.com/watch?v=5oSMYey2vao', ''),
  ('f106571a-582a-53f8-863b-cff61506b4c1', '4dc452bc-32dd-545e-913b-86dbe02b3f47', 'Standing Chest Press', 'standing chest press', 'https://www.youtube.com/watch?v=I2l8AYYSNUo', ''),
  ('585ecfc8-7484-57f2-8e1c-84508feed77a', '81e4aad0-780d-5312-aaa5-c87e01d3cb5d', 'Standing Fire Hydrant', 'standing fire hydrant', 'https://www.youtube.com/watch?v=SlNwxs_1078', ''),
  ('b8e4d0e4-76af-5854-8e60-eef62fbe570a', 'ee79f8f3-7c0b-5e0e-b1b5-502ec82a4953', 'Standing Front Leg Circle', 'standing front leg circle', 'https://www.youtube.com/watch?v=5N4gT6gLuAY', ''),
  ('82cb6fa4-f18d-5a88-b6e7-2b203265dd3e', 'a6620eb3-8c9e-54c9-bb3a-4942ef84db47', 'Standing Glute Contractions', 'standing glute contractions', 'https://www.youtube.com/watch?v=i8AMimg6sK0', 'Stand with your feet pointed straight and hip width apart.
Squeeze and release your buttocks muscles.
Do not contract your stomach muscles nor your thigh muscles; they should be relaxed.
If it seems too difficult, point your feet outward 45 degrees for the first set and then straighten your feet up for subsequent sets.
Repeat as directed on your menu.
Fun Facts
This exercise promotes proper weight distribution in a standing position.'),
  ('d60154d4-5e35-55b3-97e9-7bc84ef21b1d', 'baac41b5-dfa7-5138-9319-d493cc5cfa5b', 'Standing Glute Squeeze', 'standing glute squeeze', 'https://www.youtube.com/watch?v=6pUevE4j5qs', ''),
  ('ea025f33-a991-5f06-93b8-a6dc46a8f742', '02a522d7-b015-572c-b535-d4b8091c4694', 'Standing Hip CARs', 'standing hip cars', 'https://www.youtube.com/watch?v=PcEBTgViVME', ''),
  ('297d03d3-81a5-51b9-88f4-59482fb12d1a', '1866ddb6-f545-5cbf-9abd-d17f7d127e3c', 'Standing Hip Circle', 'standing hip circle', 'https://www.youtube.com/watch?v=YxFsCJQ9eQM', ''),
  ('af98e8cd-c88c-5a80-804e-9394ca13bf0f', 'a74da088-5035-5472-8d66-6b4d89ba3e33', 'Standing Hip Thrust', 'standing hip thrust', 'https://www.youtube.com/watch?v=MyPEWUTIOmU', ''),
  ('df8a435a-a5d1-572d-937b-c63d23b38431', '08ab9f10-ea8f-55a8-adaa-279af897e724', 'Standing Motorcycle Row', 'standing motorcycle row', 'https://www.youtube.com/watch?v=i-9oVuWe1_s', ''),
  ('d5c296c3-2f5d-5e1a-b3d2-8eea9f3559f7', '9ecb7468-3b20-54dd-b5f9-2e81df936ede', 'Star Crunch', 'star crunch', 'https://www.youtube.com/watch?v=Z7Sx8pzEFbA', ''),
  ('6857d5cc-e027-5055-b433-2f87daa4722a', '3d6c576d-6d39-53a9-b075-aecae2f3a674', 'Star Excursions', 'star excursions', 'https://www.youtube.com/watch?v=fA3J_7B_ysQ', ''),
  ('46acdbc9-5785-54f8-9844-6eaeaad87b99', '03a9e956-9b16-5438-adf4-fbde6568c298', 'Star Jack', 'star jack', 'https://www.youtube.com/watch?v=yYHiKGyBOgc', ''),
  ('912248f9-fe7e-5ce4-b8f3-98ae80167da3', '796be3a7-a95a-5f55-92b4-fb986aae92a7', 'Static Back', 'static back', 'https://www.youtube.com/watch?v=NarpzRBfIoI', 'Lie on your back with your legs up over your inflatable large block or up over a chair/couch.
Your arms are at 45 degrees and your palms up.
Try to relax your upper back and notice if your low back is flat evenly from left to right.
HOLD

What this E-cise™ does
This exercise creates horizontal load between shoulder and pelvis, which contributes to thoracic extension by engaging the stabilizers and flexors of the hip. This position helps prevent compensation from occurring while performing other types of muscular work.'),
  ('70fd05eb-8fa5-525e-a79d-3a6c48ed58ce', '37a510d1-ca24-5705-9a09-d158f3d05e84', 'Static Back Knee Pillow Squeezes', 'static back knee pillow squeezes', 'https://www.youtube.com/watch?v=ziKTUBdlqW8', 'Lie on your back with your legs up over a block or chair.
Place a pillow between your knees.
Place your arms out to the sides at 45 degrees from your body with palms up.
Relax your upper back.
Squeeze your knees into the pillow then release.
Try not to contract your stomach/abdominal muscles while squeezing.
Repeat as directed on your menu.'),
  ('09dd6a28-8c26-5115-8007-01139fcc3a5c', 'f21d17d1-cda7-520b-9261-f4e91da87150', 'Static Back Pullovers', 'static back pullovers', 'https://www.youtube.com/watch?v=B6yd7tSMkWU', 'Lie on your back with your legs up over a large block or chair, knees bent at 90 degrees.
There should be a small pillow or block placed directly above your head at arms length.
Relax your legs, lower back and stomach.
Reach arms straight up above your chest, elbows locked and hands clasped together.
Now lower your hands down to the floor, above your head.
Return your arms to the starting position and repeat as directed on your menu.
Fun Facts
This exercise engages spinal extensors. This Static Back position creates horizontal load between shoulder and pelvis, which contributes to thoracic extension by engaging the stabilizers and flexors of the hip. This position helps prevent compensation from occurring while performing other types of muscular work.'),
  ('63931e4a-3589-5d8b-81b5-f99458accc79', '15dab6fa-17b7-5acc-adc7-ee48b2b101a3', 'Static Extension Position', 'static extension position', 'https://video.trainerize.com/videos/22718318/13794c88-755d-4e9a-9d40-1c51fd44a95c/HD.mp4', 'Start on your hands and knees.
Move your hands about 6 inches forward and then move your upper body forward so that your shoulders are above your hands.
Your hips are now forward of your knees about 6 inches.
Keep your elbows straight and allow your shoulder blades to collapse together while your low back arches.
Drop your head.
Your low back arches because your hips roll forward to allow this movement to occur.
HOLD
What this E-cise™ does
This exercise promotes lumbar and thoracic extension through bilateral hip demand.'),
  ('a2214acf-cf14-52cb-9e59-bbc1bafd65b6', '50b31737-ac5d-5afe-b8ac-b356f758546b', 'Static Squat Egoscue', 'static squat egoscue', 'https://www.youtube.com/watch?v=UhxBgD22KkU', 'Holding on to a rail, pole, or doorknob for support, bend your knees and arch your lower back. Keep your torso straight. Lower you body so that the knees and hips are parallel. The arms should be straight and the knees aligned with hips and fee. the torso remains vertical throughout. Hold for allotted time.

This exercise works the proper lower-body muscles and structures to accomplish movement, while the top is under proper vertical load.'),
  ('8576ac57-a99c-5d7b-8dba-ed0241d69f30', '88c5f0ed-667d-5046-9272-7ed0b7117c2a', 'Static Wall', 'static wall', 'https://www.youtube.com/watch?v=r8Boser0ENU', 'Static Wall is a ''Base Position'' ... so a position you can do other exercises from IF you are able to perform this exercise correctly and pain free.

The main three things to focus on here are a) "Is my spine flat on the floor from head to tailbone? Or am I tucking under in my pelvis and lifting off slightly in my bottom meaning my tailbone isn''t in contact with the floor?" b) "Are my knees straight?" c) "Are my ankles Dorsiflexed?" (which is separate from having your toes drawn towards you.

If any of the above three lines aren''t happening, SCOOCH AWAY FROM THE WALL.'),
  ('c3c842a6-7d65-52ad-976d-fe74495573fd', '6a09e8c1-128b-56f2-a4ca-a91e9e28284b', 'Stationary Lunge Squat Max Md', 'stationary lunge squat max md', null, ''),
  ('60e33a9e-984f-5a49-a51d-24f96b81b5ff', 'a379d4fe-634b-5a35-bf58-9c7aa55eae63', 'Steering Wheel - Shoulders', 'steering wheel - shoulders', 'https://www.youtube.com/watch?v=1mth6mUtPSM', ''),
  ('cc150119-30c4-5408-9bc2-ee9d7255c1a9', 'ff716e64-9c07-5dfc-ad32-4ad909fc999b', 'Step Back', 'step back', 'https://www.youtube.com/watch?v=bVNdA-iYayg', ''),
  ('d3811f15-7305-5b37-8044-7af93456f7cf', 'a73932e9-a86f-5fab-8715-3f0a10950b45', 'Step Back - Step Up', 'step back - step up', 'https://www.youtube.com/watch?v=C4hrsqCiyyM', ''),
  ('e8b0115e-e390-5edb-ad7f-f44882d6079a', 'f517c0e5-fe30-596f-9211-2d38dba36feb', 'Step Down', 'step down', 'https://www.youtube.com/watch?v=vTSyTbpaDQ8', ''),
  ('f14650cb-6002-5bd3-865c-dcf9e7239912', '18be867f-c045-5ec2-998a-55ecc3d509c8', 'Straight Leg Bridge', 'straight leg bridge', 'https://www.youtube.com/watch?v=kRKjiRIaYYg', ''),
  ('33b1b31d-7545-5fbe-ba2c-3660942e36f8', '50032853-9c64-5943-8983-064fdd3d2c4d', 'Strength/Agility Class', 'strength/agility class', null, 'Class at APF'),
  ('7981fcfb-d9c5-570c-a354-41a1fc82664b', '5b132e42-238a-5e99-9c27-17a9d8785713', 'Subscapularis Release', 'subscapularis release', 'https://www.youtube.com/watch?v=RZLXot9hhLY', ''),
  ('f4f5df29-c2ed-56a0-889d-0239913852a2', 'c3a3e168-3830-5e7b-8f46-2872d57eebe3', 'Suitcase Carry', 'suitcase carry', 'https://www.youtube.com/watch?v=y-hn_Ha1-RE', ''),
  ('3b4da4ce-1850-5173-a710-eec38f792334', '1901cc07-eed9-5dff-a176-a7b958945244', 'Suitcase Deadlift', 'suitcase deadlift', 'https://www.youtube.com/watch?v=gFAkRBi5MSM', ''),
  ('b6638cb9-049a-5b8c-9d77-fb5398aeff84', '74d2cabe-35d4-53af-ab64-3f057c63a4e6', 'Sumo Goodmorning', 'sumo goodmorning', 'https://www.youtube.com/watch?v=eUatLxV_Y80', 'Instructions:
1) Stand straight with a barbell resting on the back of your shoulders with a firm grip on each side. Make sure your feet are wider than your hips.

2) Start by bending your body forward using your hips, until your upper body is parallel to the floor.

3) Pause, and then raise your upper body back up. Repeat.'),
  ('6b690d4f-8cac-5caf-ab62-04076ce84d53', 'a09663fb-5e34-5847-baae-a6d72c876ee8', 'Sumo Squat Hold w/Calf Raise', 'sumo squat hold w/calf raise', 'https://www.youtube.com/watch?v=wYoE11arXIw', ''),
  ('edc0630a-6264-5f96-9c94-5f16bb6e30a3', 'fe45f46b-cd1a-5c63-867e-da3c76a9815c', 'Sumo Squat Jump', 'sumo squat jump', 'https://www.youtube.com/watch?v=wg1aM2MLynM', ''),
  ('0ada02d3-b4bb-5af5-bcfd-6ea75eb63c0c', '81aea4ff-ad51-5319-b24e-3603d9788873', 'Sumo Squat/Upright Row', 'sumo squat/upright row', 'https://www.youtube.com/watch?v=FAIo7kzC3us', ''),
  ('dec73f31-601e-5d67-946d-4996537ab96e', '22fa6641-b701-5a75-98a7-d32de759cad8', 'Superband Bicep Curl', 'superband bicep curl', 'https://www.youtube.com/watch?v=bEoglPMX4Dc', ''),
  ('28fa9f13-2561-580d-adac-ae89604504bb', 'bfe1a685-74f0-5809-bdbf-5e3f91e905c8', 'Superband Chest Press', 'superband chest press', 'https://www.youtube.com/watch?v=HP52XGuz2Uc', ''),
  ('03ab27e0-ec2e-5beb-8132-8c52cfd0b0ee', '909d6820-a07c-5e40-a7dc-2ff47f16cbd8', 'Superband chest press-Standing', 'superband chest press-standing', 'https://www.youtube.com/watch?v=cd5MqVorBH0', ''),
  ('7e994e86-b86d-5a93-8d04-e4280ae9f45a', 'b016fc3c-e98a-5041-b416-c01bd178eba8', 'Superband Front Raise to Band Splitter', 'superband front raise to band splitter', 'https://www.youtube.com/watch?v=adsmmZKtgWU', ''),
  ('b1462321-3577-5b41-96fd-0b05fdb9c82b', '4a0255a9-169f-5a47-a999-d7b9e8c2ce94', 'Superband Glute Bridges', 'superband glute bridges', 'https://www.youtube.com/watch?v=ogqvoxyLE7Y', ''),
  ('18a95a89-7b6e-5a9d-b61f-c3e3c969d9b8', '6637e09f-19c3-5d53-843b-738564701368', 'Superband Romanian Deadlift', 'superband romanian deadlift', 'https://www.youtube.com/watch?v=NaKsZos0bIY', ''),
  ('1722931e-5f43-571a-91db-85322d599ad0', 'bc3c2a4d-e643-58f4-9e5e-17616a873502', 'Superband Sissy Squat', 'superband sissy squat', 'https://www.youtube.com/watch?v=vKiut5Q8dAc', ''),
  ('19c2a4ce-3e2f-5ce4-8c29-95a4a14404f9', '341e4291-2e2f-5fbe-95bd-0ec81037e44e', 'Superman Shoulder Press', 'superman shoulder press', 'https://www.youtube.com/watch?v=hyS3Mb7JbuA', ''),
  ('f2e085f9-b94c-57d5-bb14-6c02b5b65c87', '924b0337-90b9-5b73-b9c5-d517afe98a13', 'Superman/Banana', 'superman/banana', 'https://www.youtube.com/watch?v=o0TgtXosYak', ''),
  ('3360e370-ed97-5146-aba5-02fb764757e0', '2822bef7-9500-5aca-b804-a2d6e1c0240c', 'Supinated L Pull Up Negative', 'supinated l pull up negative', 'https://www.youtube.com/watch?v=ZNiDv6nCoSU', ''),
  ('43e8abc0-3db1-5475-8cb8-410cd422af57', 'bd812e7a-38b3-5f0b-af6b-a125be501d24', 'Supine Calf & Hamstring Stretch', 'supine calf & hamstring stretch', 'https://www.youtube.com/watch?v=3purN1o4P1U', 'Lie on your back with your knees bent
Position 1: Take a strap or belt and loop it under the ball of one foot
Firmly holding the ends of the strap, straighten that leg and PULL YOUR TOES DOWN toward your hips to feel a stretch in the calf or back of your lower leg
The straight leg should be lined up with the bent knee.
Keep your thigh/quad tight and toes pulled back
Your upper body should be relaxed throughout the e-cise, shoulders back on the floor
Position 2: Loop the strap under the heel of the straight leg
Pull back on the strap so your leg points towards the ceiling, you will feel a stretch in the back of your thigh. Keep your thigh tight and TOES RELAXED.
Do NOT let the hip lift up off the floor
Hold as directed on your menu (30 to 60 seconds)
Switch legs and repeat both positions'),
  ('b0cf1118-0c1d-5b4e-b390-ec31a87fefc6', '05cdd468-3f54-5211-a27b-3e113dbc594a', 'Supine Foot Circles', 'supine foot circles', 'https://www.youtube.com/watch?v=Fy1HEZycm_U', 'Lie on your back with your legs up over a block or chair.
Place your arms out to the sides at 45 degrees from your body with palms up.
Relax your upper back.
Circle one ankle/foot counter-clockwise, then repeat the same number of circles clockwise.'),
  ('0669823f-58e2-50f0-b429-3bf17e018494', '78182ed5-6550-5614-a659-6ac69ba1f527', 'Supine Foot Circles & Point/Flexes', 'supine foot circles & point/flexes', 'https://www.youtube.com/watch?v=CtHaVCWM6RE', 'Lie on your back with one leg extended and the other leg bent and pulled up toward your chest.
Clasp your hands behind the bent knee.
Keep the foot on the floor pointed straight up toward the ceiling and your thigh muscles relaxed.
Circle the lifted foot one way for the indicated number or repetitions, then reverse direction for the same number of reps.

Make sure the knee stays absolutely still with movement coming from the ankle and not the knee.

For the point/flexes, bring the toes back toward the shin to flex, then reverse the direction to point the foot forward for the indicated number of reps.

Switch legs and repeat.

Fun Facts
This exercise promotes proper function of the lower leg muscles and encourages stabilization of the hip joint on the same leg.'),
  ('5d8e4baa-2e97-5819-a9f1-3a7c8d4cc48c', 'e963abd4-16b5-5f1b-b0a5-9b2b8342df8b', 'Supine Groin Stretch', 'supine groin stretch', 'https://www.youtube.com/watch?v=LaAedA-2p44', 'Lie on your back with one leg up over your inflatable large block or chair.
Your other leg is straight out on the floor with it propped up from the side.
Your arms should be at 45 degrees with your palms up. Relax your upper body and notice that your low back should begin to get flatter to the floor the longer you are in this position.
HOLD and relax, then repeat on other leg.
What this E-cise™ does
This exercise promotes an elongation of the hip and groin muscles. The effect of this action will create a chain reaction of muscular response in the upper body.'),
  ('ce63d2ba-497f-5907-ab17-6371785225e9', '2efda78f-06d6-52dd-a504-eb025a8fbebd', 'Supine Psoas March', 'supine psoas march', 'https://www.youtube.com/watch?v=90mc1qhlhMM', ''),
  ('38d5b8f7-f544-5949-9a7c-37aa4ad2fc20', '3bb52f72-ef32-50b4-b4d0-6498b269acc2', 'Supine Psoas Stretch', 'supine psoas stretch', 'https://www.youtube.com/watch?v=m5nGlS6uFCs', ''),
  ('b7111ca9-cbd9-52b8-b0ac-917e8f61db06', '4803a888-21c1-5ec1-ac84-4857978b1bf0', 'Supported BGSS', 'supported bgss', 'https://www.youtube.com/watch?v=pJTutBlp-S0', ''),
  ('75a4746a-e2bc-5ed0-b3c0-d87575377826', '28296d2a-17ef-511f-a9c6-a6c1a67002bc', 'Supported Reverse Lunge', 'supported reverse lunge', 'https://www.youtube.com/watch?v=KwsXKEXmtD4', ''),
  ('e9e83b01-50f2-56a7-bc72-7268f006ee48', '49810946-37bf-5bf2-a67c-e16bbe9165f9', 'Supported Single Leg RDL', 'supported single leg rdl', 'https://www.youtube.com/watch?v=GeeZh2EKsvY', ''),
  ('b7f2bbe8-2cdc-5fce-866d-f3e8939070f6', '5fde68fe-d658-57c5-add6-1ff4c113f89a', 'Supported Split Squat', 'supported split squat', 'https://www.youtube.com/watch?v=qICHNyfyjV4', ''),
  ('11f722db-f46b-5142-8a12-91e77d0ef16e', 'd10f2469-0c52-51e9-9594-ea92e9cf7c84', 'Supported Step Up', 'supported step up', 'https://www.youtube.com/watch?v=2Qcgdqa3pAw', ''),
  ('0cc07df7-71e0-50df-8481-4ff74ef6dc9b', 'ecc89733-82b3-57d4-9c19-7144a43c0782', 'Swiss Ball Pelvic Rock', 'swiss ball pelvic rock', 'https://www.youtube.com/watch?v=n2wrHHXwp4A', ''),
  ('7bc4cac7-14e4-56d6-8e1a-e68e669a155e', '0a099569-2a9f-5b4f-bebd-9509eab91ca4', 'Switch Grip Bar Hangs', 'switch grip bar hangs', 'https://www.youtube.com/watch?v=lxlKk9IPv2I', ''),
  ('dbe15095-d7bc-57c3-bf26-998ab2889ab0', 'e63cda46-8f13-5c23-9dce-4ca29ae37545', 'Switch Lunge', 'switch lunge', 'https://www.youtube.com/watch?v=v5Ud5_g_Mhw', ''),
  ('72f92db8-4415-5e8f-98ef-492d3f821b57', '8b743ec7-e8b6-5691-827e-2064021377bf', 'Switch Lunge with Jump Squat', 'switch lunge with jump squat', 'https://www.youtube.com/watch?v=D5SeZPuFDBU', '4 Switch Lunges with 2 Jump Squat - continue to alternate for time or reps'),
  ('74017ac1-2cce-505e-a406-c4a1cbd16d39', 'b6312a06-0e73-5f50-8d9c-4c7c6f7fca0c', 'T Bar Row', 't bar row', 'https://www.youtube.com/watch?v=1SgRxHUQ0qo', ''),
  ('21610732-8334-51cf-87c9-93123b298a65', 'f3dd886e-d8c9-5dc9-b28a-460ba8cb2943', 'T Bar Squat', 't bar squat', 'https://www.youtube.com/watch?v=SbymCIitSlI', ''),
  ('58302179-facc-51a5-857f-17239e554031', '1a125e20-0b6a-50f4-bea4-db18697b81af', 'Table Top Pose', 'table top pose', 'https://www.youtube.com/watch?v=nWaOi23tXeA', ''),
  ('e0a0e725-3ffd-59bb-8325-54bba3f017bc', '05b86623-b762-530a-af12-e8e78cdc0f10', 'Table Top Reaches', 'table top reaches', 'https://www.youtube.com/watch?v=aaEnWYi0x9s', ''),
  ('518c0ca1-9165-54bc-a920-1568280d65dd', 'eb2040ed-0231-5839-96b9-e5dd7ba5d783', 'Tabletop Crunch', 'tabletop crunch', 'https://www.youtube.com/watch?v=mQevLYYRN8A', ''),
  ('df3d25b8-e5f9-5d3d-a3f8-a90ba0143839', 'c997d2ae-0a8b-54ee-873d-18965e9adcbd', 'Tall Kneeling Banded Hip Hinge', 'tall kneeling banded hip hinge', 'https://www.youtube.com/watch?v=k5rhaBH7g7Q', ''),
  ('4ed67de5-84c7-5d46-8f72-800b295159fc', '12a232bd-8aa8-5dac-b100-0c455a13d149', 'Tall Kneeling Hover', 'tall kneeling hover', 'https://www.youtube.com/watch?v=ko1fEf_6X54', ''),
  ('4fcf9630-cea6-5136-9dea-e386f983de45', 'c70ff011-de19-5825-811a-0e73defbe11d', 'Tall Kneeling Pulldown', 'tall kneeling pulldown', 'https://www.youtube.com/watch?v=Kyec2-tj72U', ''),
  ('e515b67d-d9d5-5175-a436-ba3d472d2607', '4d24df6c-995d-5c16-934b-6bd546bd2df3', 'Tempo Deadlift', 'tempo deadlift', 'https://www.youtube.com/watch?v=NmVmigp-Ylc', ''),
  ('3bc23a21-c7fe-5f6a-a625-9fd124dbd013', '12a0fadb-4f8c-5d0e-b65a-616f1f833b3e', 'Terminal Knee Extension', 'terminal knee extension', 'https://www.youtube.com/watch?v=xdKm8PSX438', ''),
  ('b84efc78-3fb4-553a-b1a1-555eaee41ed7', 'e13c1329-63bd-563e-89c5-91ed1f025b84', 'Thigh Killa', 'thigh killa', 'https://www.youtube.com/watch?v=fzyDj6RufX0', ''),
  ('db31bd5e-6dc7-5a06-897a-dad7628548ae', '01eb6bae-2411-5a18-a4b8-e43bc921b893', 'Thigh Squeeze', 'thigh squeeze', 'https://www.youtube.com/watch?v=aMW8-IIHw08', ''),
  ('3cac822d-ce91-5c16-ad9d-d3e34c8a08f8', '9c6e671c-1638-5ef0-b3df-b48fb5531467', 'Thoracic Ext on Foam Roller', 'thoracic ext on foam roller', 'https://www.youtube.com/watch?v=DAU0meAX3wc', ''),
  ('1cd38758-b715-5bb6-a417-785b61424a24', '86061af6-cb9d-52a0-9481-6c60be9aad46', 'Thoracic Spine Extension', 'thoracic spine extension', 'https://www.youtube.com/watch?v=sDQmwdOiOVM', ''),
  ('cc259504-069a-5a53-be1c-bc0a31d90674', '96ed97d5-5d33-5a43-920b-90636ee3d4a2', 'three way Abs on bench', 'three way abs on bench', null, 'leg lifts/ out and in leg lifts/ corkscrews'),
  ('c7794b91-21f4-54dc-912b-e2e0a40632d9', '3b6d45df-759b-52d2-bf30-726b5057d416', 'Thumbs Up Side Lateral Raise', 'thumbs up side lateral raise', 'https://www.youtube.com/watch?v=NjPg6WZRtQE', ''),
  ('5772d5cd-e9a1-5b15-a435-a6d4b33fb1b1', 'b69d6309-9522-5894-88df-f3f2c474cbf6', 'Tibialis Raise', 'tibialis raise', 'https://www.youtube.com/watch?v=xAMxZWG799A', ''),
  ('efa9a0dc-87c2-552e-b83b-9f5bd64e221e', '4ce75f4c-efb8-5d80-a62c-7366ccb531d5', 'Tire Flip', 'tire flip', null, ''),
  ('f16779cc-264f-5453-8ae7-a5a65f436eed', 'ee8aaf12-b347-5be5-a235-817d5ad5f26d', 'Toe Touch Squat', 'toe touch squat', 'https://www.youtube.com/watch?v=Yw8Eyn-fPSk', ''),
  ('1feb4db2-fd62-5cf5-86f1-4a9fc72e3300', 'dc6fd2e3-6cc7-5476-b025-02197a0d9335', 'Toe Touch Squat to Stand', 'toe touch squat to stand', 'https://www.youtube.com/watch?v=4FQ_72DifwE', ''),
  ('0fc0e75c-9a7e-5beb-bceb-f4da3264b366', '394bcc1e-1676-56ef-9aa9-e42ecc7eed12', 'Toes to Bar - Strict', 'toes to bar - strict', 'https://www.youtube.com/watch?v=xX9Hzi7Onnw', ''),
  ('6d02df77-11fb-56c8-b969-445a90c9dfdd', 'd0afb9cb-e27b-5a2e-aa14-1eedf8d28100', 'Toes Up Romanian Deadlift', 'toes up romanian deadlift', 'https://www.youtube.com/watch?v=XM3yn_SOVPM', ''),
  ('be92e91b-3b2a-56eb-ae2a-96edd79348e6', 'd163dfc4-f539-5766-a92d-7b7181a0344a', 'Tortoise Pose', 'tortoise pose', 'https://www.youtube.com/watch?v=EY5Ab2QSw4U', ''),
  ('d2b11ee1-9a57-5a0b-b24b-5e2db7a44a5c', 'bbdf3865-5ee1-5f5c-8c48-22d1ee2f2c26', 'Touchdown Lunge', 'touchdown lunge', 'https://www.youtube.com/watch?v=_OAaxO2N4qA', ''),
  ('de284a3d-9588-53fe-9700-59b7ac7c7e32', 'b416622b-ca90-5fab-a1da-fda4376b80ca', 'Towel Pullup', 'towel pullup', 'https://www.youtube.com/watch?v=bgRHdNsRaCs', ''),
  ('6d463f0d-8975-5523-b82b-6796386dd00e', 'd20ac41d-b1b2-5f21-9206-58d0e86674c8', 'Towel Toe Curls', 'towel toe curls', 'https://www.youtube.com/watch?v=RVbYKwWwauU', ''),
  ('19523d13-3945-57d2-9d92-c974b0c3d62c', '1b212393-3944-5469-a8f0-b6635129c169', 'Transverse Abdominal Marches', 'transverse abdominal marches', 'https://www.youtube.com/watch?v=VrwsRLFkVcU', ''),
  ('ab3f64ff-386c-570e-b2e0-ef09d7d781d2', '21a9e488-2863-5235-b586-67eff97875c8', 'Trap Bar Farmer Carry', 'trap bar farmer carry', 'https://www.youtube.com/watch?v=Zyiui0FXwns', 'Make as heavy as you can and carry for prescribed time.'),
  ('d4c545fc-1f42-5646-a35e-d231623ca60a', '30302fb3-17f4-578b-995b-01cf2dc27b67', 'Trap Bar Squat', 'trap bar squat', 'https://www.youtube.com/watch?v=CHFWSzQpdpA', ''),
  ('05663777-4ba6-5eb1-a543-287980fa25ce', 'd729d224-47c7-53d2-9f90-4222b18e61aa', 'Tree Pose', 'tree pose', 'https://www.youtube.com/watch?v=wdln9qWYloU', ''),
  ('c84cd39d-f1d6-5d83-b412-c0ce72a96995', '10c0ad5b-cc3c-5dc2-8e6c-f27a519a05c3', 'Tricep Pulldown', 'tricep pulldown', 'https://www.youtube.com/watch?v=kiuVA0gs3EI', ''),
  ('a3226231-928b-5884-8bd1-504bf0dde988', '0014d90d-cb81-53da-90e5-a1b60b10f2bb', 'Twisting Extended Side Angle', 'twisting extended side angle', 'https://www.youtube.com/watch?v=o7PpzfV_2ts', ''),
  ('aaeaf971-9171-50ea-b7dc-9c73fd3b13c8', '84623653-9b2e-5c3f-bb95-22b6fd143dd0', 'Ulnar Nerve Floss', 'ulnar nerve floss', 'https://www.youtube.com/watch?v=4wJufNeIUYE', ''),
  ('f929006c-11b8-5124-8934-d8850058a26b', 'd853d9f5-2ef8-577d-939d-5a8f5e842f14', 'Ulnar Nerve Glide', 'ulnar nerve glide', 'https://www.youtube.com/watch?v=4AQrqgaV7JE', ''),
  ('e856679e-0bcd-55e0-9a17-7a27e105222f', 'f347f4ee-68af-572b-ad8e-4e90ff6c83f1', 'Underhand BB Row', 'underhand bb row', 'https://www.youtube.com/watch?v=iCV7TzSKrpc', ''),
  ('bc08e14b-60e1-5d16-8320-12759813f09a', 'b2e06639-557c-515a-a2ec-b40e05b12736', 'Underhand DB Row', 'underhand db row', 'https://www.youtube.com/watch?v=IRwA9w9AK50', ''),
  ('1705f4ea-eb47-5560-adba-93e4c497d4ca', '66bdf897-6e07-595b-9c5a-490d7b2cca2d', 'Underhand High Cable Row', 'underhand high cable row', 'https://www.youtube.com/watch?v=6E2q-F-M494', ''),
  ('71d8dc82-e3af-5e30-84f3-629328d19d5d', '120d65a9-34b6-53b0-ae31-669f02911cbb', 'Upper cut', 'upper cut', 'https://www.youtube.com/watch?v=IfS4F8CxB3s', ''),
  ('2752b0ee-e8db-51ce-af14-fc4792df752e', '61fb1d01-4216-5847-be3f-c0dcc210f487', 'Upperbody Stretch', 'upperbody stretch', 'https://www.youtube.com/watch?v=LvOwRW6EoSQ', ''),
  ('a97b02a1-be5b-51ab-a3f6-ccabea166488', 'e03cfb18-89c1-5938-929f-59d1d6ad2104', 'Upperbody Warmup', 'upperbody warmup', 'https://www.youtube.com/watch?v=-C-YAwPYIAA', ''),
  ('702752c3-b4f6-5fec-886d-ec34d261873a', '13f0249c-2c54-5941-a03d-55a16ac1dd4f', 'Uppercut', 'uppercut', 'https://www.youtube.com/watch?v=IfS4F8CxB3s', ''),
  ('99ee080a-be73-5d84-ba21-5930b27bbb55', '56569efd-1aa7-5609-b3a8-20ed9b62d99e', 'Upright Row to Front Raise', 'upright row to front raise', 'https://www.youtube.com/watch?v=uG6QviH_vX4', ''),
  ('a0a4f33a-9ef9-5cea-9979-dd24df6cd3b5', 'f8ab95fa-2820-5a39-8f7e-b510fdade84b', 'Upright Shoulder Rotation', 'upright shoulder rotation', 'https://www.youtube.com/watch?v=jQ4TKUEVDoc', ''),
  ('abd0324f-a82b-5a7d-b9bd-49e057fc6b99', 'a9631617-ca16-54e3-818a-33b9c6e36d97', 'VBar Cable Squat', 'vbar cable squat', 'https://www.youtube.com/watch?v=lczCggDfXqs', ''),
  ('7bc71baa-5097-5be7-8dae-d8cbb7b7d0f7', '155960d8-65f5-5eb5-ab9a-829b55562ef1', 'Vertical Jump', 'vertical jump', 'https://www.youtube.com/watch?v=Wzwf0eDAMCE', ''),
  ('696dea28-a01c-58f1-bbb2-f91fb8a6157e', 'b9737ab2-469b-58dd-a549-e45fa2a1df58', 'Waiter Carry', 'waiter carry', 'https://www.youtube.com/watch?v=BOiPn_WHytg', ''),
  ('49daed6c-80ca-54b1-8e15-aba04e6f1361', '99e9c6ed-879d-55fc-bd85-2406dd8e1b92', 'Wall Angel', 'wall angel', 'https://www.youtube.com/watch?v=cvx06snMQ3A', ''),
  ('062bd54c-e0e6-5e21-a3f0-835294ef87f6', '168dbd76-ade0-5088-8378-e1697fe2e08d', 'Wall Box Squat', 'wall box squat', 'https://www.youtube.com/watch?v=WYqzpv7VsfI', ''),
  ('d78fb062-8b53-5d89-afd4-b0e8bddc9341', 'e28e3238-694e-5c12-860d-71cd665a784f', 'Wall Bridge Hold w/Abductions', 'wall bridge hold w/abductions', null, ''),
  ('8231ad88-edca-55f0-9d59-40766f77b356', '66eebee6-3222-548c-9102-d601f2b23df5', 'Wall Glute Bridge', 'wall glute bridge', 'https://www.youtube.com/watch?v=xoR8-txs6OQ', ''),
  ('ba17bfa3-b543-5627-aa6e-76201aace778', 'a79655ef-f464-599b-a1e3-970b537cf8de', 'Wall Press Deadbug', 'wall press deadbug', 'https://www.youtube.com/watch?v=9V3N2q1TyOY', ''),
  ('d5189562-fb72-5beb-8e4f-c2c590c07b7d', '05fa5d8d-2478-5951-88ef-d8928bd0dd15', 'Wall Pushup', 'wall pushup', 'https://www.youtube.com/watch?v=YB0egDzsu18', ''),
  ('c631984d-b3a9-5d91-8ec6-e066a1e81a99', '20157acd-4c70-587c-bcf4-43f8149f3f81', 'Wall Sit with Adductor Squeeze', 'wall sit with adductor squeeze', 'https://www.youtube.com/watch?v=zxRafspd9HE', ''),
  ('85a092a5-a342-54f4-b495-b46395a489c8', '7ac284c4-fec1-57be-b5c5-2c39c0dd3964', 'Wall Sit with Heel and Toe Raise', 'wall sit with heel and toe raise', 'https://www.youtube.com/watch?v=ULydspnZspM', ''),
  ('731fac69-8aa2-53a9-b20b-f49e5808a586', '30588e07-5ba7-5720-a863-de38e3f0e323', 'Wall Supported Band Abduction', 'wall supported band abduction', 'https://www.youtube.com/watch?v=pk1jrZ7hcuw', ''),
  ('0b44b4dd-81b7-5f58-b4e7-6e32204968b8', '70391b88-0b3e-5c5b-a0dd-2708380c5416', 'Wall Supported Glute Squat', 'wall supported glute squat', 'https://www.youtube.com/watch?v=VE4Sa32JzzA', 'Wall-Supported Glute Squat

Stand sideways next to a wall with the leg closest to the wall bent and your knee pressing firmly into the wall. Keep your standing foot planted and your core engaged.

Push your hips back and sit down into the glute of your standing leg, keeping your knee tracking over your toes. Maintain pressure into the wall throughout the entire movement. Drive through the heel of your standing leg and squeeze your glute to return to standing.

Focus: Keep your hips level, control the movement, and really load the glute of the standing leg.'),
  ('5087c220-4332-5bca-9dca-4a3a00340230', 'e236210b-6a30-5370-925c-20b81a4221f7', 'Wall Supported Romanian Deadlift', 'wall supported romanian deadlift', 'https://www.youtube.com/watch?v=p5uDsETijHQ', ''),
  ('e5041155-78ce-539f-a93f-febc70544988', '0805debf-acc6-5cf1-be85-b8cec8ead231', 'Wall Towels', 'wall towels', 'https://www.youtube.com/watch?v=J3LUvWokQC8', 'Stand with your back against the wall, feet shoulder-width apart and square. Place one 3 inch diameter towel behind the neck and another in the small of the back. Hold for allotted time.'),
  ('f01896a1-d70c-504e-8dd5-e7dbab7bbfbc', '94557d5a-4904-5278-a32d-17360b10b6ab', 'Warrior 1', 'warrior 1', 'https://www.youtube.com/watch?v=5rT--p_cLOc', ''),
  ('84a7a1a4-1ea8-50ce-bc51-f8943e6cdc73', '31293eae-2c8c-5b44-9e8b-8f7edfc0253d', 'Warrior 2', 'warrior 2', 'https://www.youtube.com/watch?v=4Ejz7IgODlU', 'Stand in Tadasana (Mountain Pose). Turn your right foot slightly to the right and your left foot out to the left 90 degrees. Exhale and bend your left knee over the left ankle, so that the shin is perpendicular to the floor. Stretch the arms away from the space between the shoulder blades, parallel to the floor.'),
  ('323f49c9-2d01-507a-9324-5172f6a82ce3', '90d77db3-e95f-54f4-a531-ddca5272a781', 'Warrior 3', 'warrior 3', 'https://www.youtube.com/watch?v=S74efRiLo6k', ''),
  ('3b751890-8a0c-5646-8b6e-70d7af4b93c8', '8cece7a0-2b1f-501a-bd89-1fa52e52a34c', 'Yoga Block Cat Cow', 'yoga block cat cow', 'https://www.youtube.com/watch?v=BUp2ub2HcG0', ''),
  ('3cbbf78b-3a77-5c91-8a71-563cee287fe6', '40328d7f-6b99-57a2-826f-208134904e9d', 'YTWL', 'ytwl', 'https://www.youtube.com/watch?v=1RsEmC4Us9c', ''),
  ('78297cf0-b0a2-5eec-96a8-ea49f67eed85', '1e1a204e-6037-56d4-a42b-8cd2b9bd55c7', 'Z Stretch', 'z stretch', null, '10 count hold bent-over in center walk to side in bent-over position 10 count hold, walk back to center 10 count hold, situp and twist to side hold on to knee and foot 10 count hold - that is 1 rept'),
  ('d50382f6-78d3-543e-b8ca-86fa1610ef84', '39c48f7d-e469-53cc-be6a-a8ad9bc99432', 'Zig Zag Run', 'zig zag run', 'https://www.youtube.com/watch?v=RLVDfwN883k', ''),
  ('df9db565-53ee-5c2b-85cd-f0fbb206eb48', '477a2894-2219-5e3b-9013-527bdfc8debc', 'Zottman Preacher Curl', 'zottman preacher curl', 'https://www.youtube.com/watch?v=prfNS4YiAqU', '');

update exercises as exercise
set
  video_url = demo.video_url,
  cues = case
    when coalesce(trim(exercise.cues), '') = '' and demo.cues <> '' then demo.cues
    else exercise.cues
  end
from trainerize_custom_demos as demo
where exercise.scope in ('production', 'preview')
  and lower(trim(exercise.name)) = demo.name_key
  and demo.video_url is not null;

update exercises as exercise
set cues = demo.cues
from trainerize_custom_demos as demo
where exercise.scope in ('production', 'preview')
  and lower(trim(exercise.name)) = demo.name_key
  and coalesce(trim(exercise.cues), '') = ''
  and demo.cues <> '';

insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
select demo.production_id, 'production', demo.name, 'Full body', 'Bodyweight', demo.cues, demo.video_url
from trainerize_custom_demos as demo
where not exists (
  select 1
  from exercises as exercise
  where exercise.scope = 'production'
    and lower(trim(exercise.name)) = demo.name_key
)
on conflict (id) do nothing;

insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
select demo.preview_id, 'preview', demo.name, 'Full body', 'Bodyweight', demo.cues, demo.video_url
from trainerize_custom_demos as demo
where exists (select 1 from coaches where scope = 'preview')
  and not exists (
    select 1
    from exercises as exercise
    where exercise.scope = 'preview'
      and lower(trim(exercise.name)) = demo.name_key
  )
on conflict (id) do nothing;

drop table trainerize_custom_demos;
