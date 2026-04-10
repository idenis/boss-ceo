#!/bin/bash
set -e
cd /tmp/boss-renders
mkdir -p cintrico-v3

echo "=== Downloading images ==="
for i in 1 2 3 4 5 6 7 8; do
  curl -sL "https://picsum.photos/1280/720?random=$i" -o cintrico-v3/bg$i.jpg
done
echo "Downloaded 8 images"

echo "=== Generating narration ==="
echo "In a world where technology drives success, two leaders stand out. Cendien, a Dallas-based certified minority business enterprise, has spent over 25 years delivering managed IT services, ERP solutions for Infor, Oracle, PeopleSoft, and Workday, cloud migration, cybersecurity, and IT staffing to over 500 government clients across 8 states. Now, Cintrico, their AI technology division, is transforming business operations with 70 AI studios, 38 specialized agents, and 77 intelligence engines. Together, Cendien and Cintrico deliver AI-powered IT excellence with 99.9 percent uptime. Visit cintrico.com to transform your business." | /opt/piper/piper/piper --model /opt/piper/en_US-lessac-medium.onnx --output_file cintrico-v3/narration.wav 2>&1
echo "Narration done: $(ls -lh cintrico-v3/narration.wav | awk '{print $5}')"

echo "=== Rendering scenes with Ken Burns ==="

ffmpeg -y -loop 1 -i cintrico-v3/bg1.jpg -t 12 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=300:s=1280x720,drawbox=x=0:y=ih*0.3:w=iw:h=ih*0.4:color=black@0.6:t=fill,drawtext=text='Empowering Businesses':fontcolor=white:fontsize=56:x=(w-text_w)/2:y=h*0.4:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Cintrico + Cendien':fontcolor=0x5DCAA5:fontsize=36:x=(w-text_w)/2:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s1.mp4 2>/dev/null
echo "Scene 1 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg2.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.25:w=iw:h=ih*0.5:color=black@0.65:t=fill,drawtext=text='25+ Years':fontcolor=white:fontsize=64:x=w*0.1:y=h*0.3:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='500+ Clients':fontcolor=0x5DCAA5:fontsize=64:x=w*0.55:y=h*0.3:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='8 States':fontcolor=white:fontsize=48:x=w*0.1:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf,drawtext=text='99.9%% Uptime':fontcolor=0x5DCAA5:fontsize=48:x=w*0.55:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s2.mp4 2>/dev/null
echo "Scene 2 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg3.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.2:w=iw:h=ih*0.65:color=black@0.7:t=fill,drawtext=text='IT Services':fontcolor=0x5DCAA5:fontsize=44:x=(w-text_w)/2:y=h*0.25:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Managed IT   ERP Solutions':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=h*0.40:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf,drawtext=text='Cloud Migration   Azure':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=h*0.50:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf,drawtext=text='Cybersecurity   IT Staffing':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=h*0.60:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s3.mp4 2>/dev/null
echo "Scene 3 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg4.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.3:w=iw:h=ih*0.4:color=black@0.6:t=fill,drawtext=text='Cintrico AI Platform':fontcolor=0x6B5CE7:fontsize=48:x=(w-text_w)/2:y=h*0.35:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='The Future of Business Intelligence':fontcolor=white:fontsize=28:x=(w-text_w)/2:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s4.mp4 2>/dev/null
echo "Scene 4 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg5.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.25:w=iw:h=ih*0.5:color=black@0.65:t=fill,drawtext=text='70 Studios':fontcolor=white:fontsize=64:x=w*0.1:y=h*0.3:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='38 AI Agents':fontcolor=0x6B5CE7:fontsize=64:x=w*0.55:y=h*0.3:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='77 Engines':fontcolor=white:fontsize=48:x=w*0.1:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf,drawtext=text='Council Router':fontcolor=0x6B5CE7:fontsize=48:x=w*0.55:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s5.mp4 2>/dev/null
echo "Scene 5 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg6.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.3:w=iw:h=ih*0.4:color=black@0.6:t=fill,drawtext=text='Certified MBE':fontcolor=0x5DCAA5:fontsize=44:x=(w-text_w)/2:y=h*0.35:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='CJIS  HIPAA  NIST  PCI':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=h*0.5:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s6.mp4 2>/dev/null
echo "Scene 6 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg7.jpg -t 11 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=275:s=1280x720,drawbox=x=0:y=ih*0.3:w=iw:h=ih*0.4:color=black@0.5:t=fill,drawtext=text='AI-Powered IT Excellence':fontcolor=white:fontsize=44:x=(w-text_w)/2:y=h*0.4:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Transforming Government Technology':fontcolor=0x5DCAA5:fontsize=28:x=(w-text_w)/2:y=h*0.52:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s7.mp4 2>/dev/null
echo "Scene 7 done"

ffmpeg -y -loop 1 -i cintrico-v3/bg8.jpg -t 12 \
  -vf "zoompan=z='min(zoom+0.001,1.15)':d=300:s=1280x720,drawbox=x=0:y=ih*0.3:w=iw:h=ih*0.4:color=0x0F8A8A@0.8:t=fill,drawtext=text='Visit cintrico.com':fontcolor=white:fontsize=56:x=(w-text_w)/2:y=h*0.38:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Transform Your Business With AI':fontcolor=white:fontsize=28:x=(w-text_w)/2:y=h*0.52:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p cintrico-v3/s8.mp4 2>/dev/null
echo "Scene 8 done"

echo "=== Concatenating ==="
cat > cintrico-v3/list.txt << EOF
file '/tmp/boss-renders/cintrico-v3/s1.mp4'
file '/tmp/boss-renders/cintrico-v3/s2.mp4'
file '/tmp/boss-renders/cintrico-v3/s3.mp4'
file '/tmp/boss-renders/cintrico-v3/s4.mp4'
file '/tmp/boss-renders/cintrico-v3/s5.mp4'
file '/tmp/boss-renders/cintrico-v3/s6.mp4'
file '/tmp/boss-renders/cintrico-v3/s7.mp4'
file '/tmp/boss-renders/cintrico-v3/s8.mp4'
EOF
ffmpeg -y -f concat -safe 0 -i cintrico-v3/list.txt -c copy cintrico-v3/concat.mp4 2>/dev/null
echo "Concat done"

echo "=== Adding voice narration ==="
ffmpeg -y -i cintrico-v3/concat.mp4 -i cintrico-v3/narration.wav -c:v copy -c:a aac -b:a 128k -shortest cintrico-v3/final.mp4 2>/dev/null
echo "=== DONE ==="
ls -lh cintrico-v3/final.mp4
