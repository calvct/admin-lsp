set -a; . ./.env; set +a
mariadb -uroot lsp_poc -e "update users set role='admin', active=true where username in ('admin','admin2'); update users set active=false where username='budi'"
pkill -f "next start" 2>/dev/null; (setsid npx next start -p 3055 >/tmp/next.log 2>&1 &); sleep 6
cat > _tok.mjs <<'EOF'
import { SignJWT } from 'jose'
const key = new TextEncoder().encode(process.env.AUTH_SECRET)
for (const uid of process.argv.slice(2)) console.log(await new SignJWT({ uid: Number(uid) }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h').sign(key))
EOF
id(){ mariadb -uroot lsp_poc -N -e "select id from users where username='$1'"; }
read TA TP TV TB <<< $(node _tok.mjs $(id admin) $(id po001-a) $(id ratna) $(id budi) | tr '\n' ' ')
code(){ curl -s -o /dev/null -w "%{http_code} %{redirect_url}" -H "Cookie: session=$2" "http://localhost:3055$1"; }
c(){ curl -s -H "Cookie: session=$2" "http://localhost:3055$1"; }
echo "admin  /            -> $(code / $TA)"
for u in /admin /admin/pengguna /admin/pengguna/baru /admin/pengguna/$(id po001-a) /admin/po /admin/lsp /admin/lsp/1 /letters/new; do echo "admin  $u -> $(code $u $TA)"; done
echo "PO     /admin       -> $(code /admin $TP)"
echo "verif  /admin/lsp   -> $(code /admin/lsp $TV)"
echo "akun nonaktif /     -> $(code / $TB)"
echo "tanpa login /admin  -> $(code /admin 'x')"
echo "menu admin: $(c /admin $TA | grep -o 'Pengguna</a>\|>PO</a>\|LSP &amp; skema</a>' | tr '\n' ' ')"
echo "menu PO: Surat=$(c / $TP | grep -c '>Surat</a>') Pengguna=$(c / $TP | grep -c 'Pengguna</a>')"
echo "tombol Buat surat: PO=$(c / $TP | grep -c 'Buat surat') verifikator=$(c / $TV | grep -c 'Buat surat')"
echo "filter peran=po: $(c '/admin/pengguna?peran=po' $TA | grep -o '[0-9]* akun' | head -1) | cari budi: $(c '/admin/pengguna?q=budi' $TA | grep -c 'budi')"
echo "form LSP: $(c /admin/lsp/1 $TA | grep -o 'name="nomorTerakhir"[^>]*' | head -1)"
echo "daftar LSP contoh nomor: $(c /admin/lsp $TA | grep -o '[A-Za-z0-9.-]*/[0-9]\{1,4\}/[A-Za-z0-9-]*/[IVX]*/20[0-9][0-9]' | head -3 | tr '\n' ' ')"
rm -f _tok.mjs
