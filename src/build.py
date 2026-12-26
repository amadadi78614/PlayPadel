import os
HERE=os.path.dirname(os.path.abspath(__file__))
P=os.path.join(HERE,'parts')+'/'
r=lambda f: open(P+f).read()
js=r('a_data.js')+'\n'+r('a_scoring.js')+'\n'+r('a_roster.js')+'\n'+r('scene_chunk.js')+'\n'+r('scene_sponsors.js')+'\n'+r('scene_fx.js')+'\n'+r('stroke_baked_bank.js')+'\n'+r('stroke_animation_system.js')+'\n'+r('b_players.js')+'\n'+r('c_game.js')+'\n'+r('e_drills.js')+'\n'+r('g_online.js')+'\n'+r('g_net.js')+'\n'+(lambda d: d[:d.rstrip().rfind('})();')])(r('d_ui.js'))+'\n'+r('h_challenges.js')+'\n'+r('i_i18n.js')+'\n})();\n'
import hashlib, base64
# The Lowveld backdrop is embedded in the page: it then shows on every phone even if a separate image request is blocked or cached badly.
js=js.replace('__BACKDROP_SRC__','data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(HERE,'assets','backdrop-lowveld.jpg'),'rb').read()).decode())
js=js.replace('__BUILD__', hashlib.sha1(js.encode()).hexdigest()[:7])
out=r('head.html')+r('body.html')+'\n<script src="three.min.js"></script>\n<script src="GLTFLoader.js"></script>\n<script src="SkeletonUtils.js"></script>\n<script>\n'+js+'</script>\n'
open(os.path.join(HERE,'padel-doubles-3d.html'),'w').write(out); print(len(out))
