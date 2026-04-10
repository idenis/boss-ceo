#!/bin/bash
set -e
cd /tmp/boss-renders
mkdir -p cintrico-movie

echo "=== Downloading 8 AI-generated video clips ==="
curl -sL "https://v3b.fal.media/files/b/0a959da2/X5sXIAzmUYHlHPXAH_sGp_output.mp4" -o cintrico-movie/clip1.mp4
curl -sL "https://v3b.fal.media/files/b/0a959d9e/VALhaGCGEaUHbEOC3JKMz_output.mp4" -o cintrico-movie/clip2.mp4
curl -sL "https://v3b.fal.media/files/b/0a959da1/AAzBThhQzYL5kwsdFSCrM_output.mp4" -o cintrico-movie/clip3.mp4
curl -sL "https://v3b.fal.media/files/b/0a959da0/GDs65qn_Cd8FrKO8Fj1aL_output.mp4" -o cintrico-movie/clip4.mp4
curl -sL "https://v3b.fal.media/files/b/0a959da6/U4k4XuU700INq5omsiFlR_output.mp4" -o cintrico-movie/clip5.mp4
curl -sL "https://v3b.fal.media/files/b/0a959d9e/pS_77Ky4ZXk-z7SjgFmf3_output.mp4" -o cintrico-movie/clip6.mp4
curl -sL "https://v3b.fal.media/files/b/0a959d9d/jEznFB_y8OiSIlwKsYr8j_output.mp4" -o cintrico-movie/clip7.mp4
curl -sL "https://v3b.fal.media/files/b/0a959d9e/cPVRVLPRvRNjOLKPVQljS_output.mp4" -o cintrico-movie/clip8.mp4
echo "All clips downloaded"
ls -lh cintrico-movie/clip*.mp4

echo "=== Generating voice narration ==="
echo "In a world where technology drives success, two leaders stand out. Cendien, a Dallas-based certified minority business enterprise, has spent over 25 years delivering managed IT services, ERP solutions for Infor, Oracle, PeopleSoft, and Workday, cloud migration, cybersecurity, and IT staffing to over 500 government clients across 8 states. Now, Cintrico, their AI technology division, is transforming business operations with 70 AI studios, 38 specialized agents, and 77 intelligence engines. Together, Cendien and Cintrico deliver AI-powered IT excellence with 99.9 percent uptime. Visit cintrico.com to transform your business with AI." | /opt/piper/piper/piper --model /opt/piper/en_US-lessac-medium.onnx --output_file cintrico-movie/narration.wav 2>&1
echo "Narration done: $(ls -lh cintrico-movie/narration.wav | awk '{print $5}')"

echo "=== Normalizing clips to same format ==="
for i in 1 2 3 4 5 6 7 8; do
  ffmpeg -y -i cintrico-movie/clip${i}.mp4 \
    -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,drawbox=x=0:y=ih*0.7:w=iw:h=ih*0.3:color=black@0.5:t=fill" \
    -c:v libx264 -preset fast -pix_fmt yuv420p -r 24 \
    -c:a aac -ar 44100 -ac 2 \
    -t 10 \
    cintrico-movie/norm${i}.mp4 2>/dev/null
  echo "Normalized clip $i"
done

echo "=== Adding text overlays ==="
# Scene 1: Title
ffmpeg -y -i cintrico-movie/norm1.mp4 \
  -vf "drawtext=text='Empowering Businesses':fontcolor=white:fontsize=52:x=(w-text_w)/2:y=h*0.75:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Cintrico + Cendien':fontcolor=0x5DCAA5:fontsize=32:x=(w-text_w)/2:y=h*0.85:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final1.mp4 2>/dev/null
echo "Text overlay 1 done"

# Scene 2: IT Team
ffmpeg -y -i cintrico-movie/norm2.mp4 \
  -vf "drawtext=text='25+ Years of IT Excellence':fontcolor=white:fontsize=40:x=(w-text_w)/2:y=h*0.75:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='500+ Government Clients':fontcolor=0x5DCAA5:fontsize=28:x=(w-text_w)/2:y=h*0.86:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final2.mp4 2>/dev/null
echo "Text overlay 2 done"

# Scene 3: Cloud
ffmpeg -y -i cintrico-movie/norm3.mp4 \
  -vf "drawtext=text='Cloud   ERP   Cybersecurity':fontcolor=white:fontsize=36:x=(w-text_w)/2:y=h*0.77:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Managed IT   Staffing':fontcolor=0x5DCAA5:fontsize=28:x=(w-text_w)/2:y=h*0.87:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final3.mp4 2>/dev/null
echo "Text overlay 3 done"

# Scene 4: AI
ffmpeg -y -i cintrico-movie/norm4.mp4 \
  -vf "drawtext=text='Cintrico AI Platform':fontcolor=0x6B5CE7:fontsize=44:x=(w-text_w)/2:y=h*0.75:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='The Future of Business Intelligence':fontcolor=white:fontsize=26:x=(w-text_w)/2:y=h*0.86:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final4.mp4 2>/dev/null
echo "Text overlay 4 done"

# Scene 5: Team
ffmpeg -y -i cintrico-movie/norm5.mp4 \
  -vf "drawtext=text='70 Studios   38 Agents   77 Engines':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=h*0.77:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Council Router   Multi-Model AI':fontcolor=0x6B5CE7:fontsize=26:x=(w-text_w)/2:y=h*0.87:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final5.mp4 2>/dev/null
echo "Text overlay 5 done"

# Scene 6: Government
ffmpeg -y -i cintrico-movie/norm6.mp4 \
  -vf "drawtext=text='Certified MBE':fontcolor=0x5DCAA5:fontsize=44:x=(w-text_w)/2:y=h*0.75:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='CJIS   HIPAA   NIST   PCI':fontcolor=white:fontsize=28:x=(w-text_w)/2:y=h*0.87:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final6.mp4 2>/dev/null
echo "Text overlay 6 done"

# Scene 7: Transformation
ffmpeg -y -i cintrico-movie/norm7.mp4 \
  -vf "drawtext=text='AI-Powered Transformation':fontcolor=white:fontsize=40:x=(w-text_w)/2:y=h*0.77:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='99.9%% Uptime SLA':fontcolor=0x5DCAA5:fontsize=28:x=(w-text_w)/2:y=h*0.87:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final7.mp4 2>/dev/null
echo "Text overlay 7 done"

# Scene 8: CTA
ffmpeg -y -i cintrico-movie/norm8.mp4 \
  -vf "drawtext=text='Visit cintrico.com':fontcolor=white:fontsize=52:x=(w-text_w)/2:y=h*0.75:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf,drawtext=text='Transform Your Business With AI':fontcolor=0x5DCAA5:fontsize=28:x=(w-text_w)/2:y=h*0.87:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" \
  -c:v libx264 -preset fast -pix_fmt yuv420p -c:a copy cintrico-movie/final8.mp4 2>/dev/null
echo "Text overlay 8 done"

echo "=== Concatenating all scenes ==="
cat > cintrico-movie/list.txt << EOF
file '/tmp/boss-renders/cintrico-movie/final1.mp4'
file '/tmp/boss-renders/cintrico-movie/final2.mp4'
file '/tmp/boss-renders/cintrico-movie/final3.mp4'
file '/tmp/boss-renders/cintrico-movie/final4.mp4'
file '/tmp/boss-renders/cintrico-movie/final5.mp4'
file '/tmp/boss-renders/cintrico-movie/final6.mp4'
file '/tmp/boss-renders/cintrico-movie/final7.mp4'
file '/tmp/boss-renders/cintrico-movie/final8.mp4'
EOF
ffmpeg -y -f concat -safe 0 -i cintrico-movie/list.txt -c copy cintrico-movie/concat.mp4 2>/dev/null
echo "Concat done"

echo "=== Mixing with voice narration ==="
ffmpeg -y -i cintrico-movie/concat.mp4 -i cintrico-movie/narration.wav \
  -filter_complex "[1:a]apad[narr];[0:a][narr]amix=inputs=2:duration=shortest:weights=0.3 1[aout]" \
  -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k \
  cintrico-movie/final.mp4 2>/dev/null
echo "=== MOVIE COMPLETE ==="
ls -lh cintrico-movie/final.mp4
