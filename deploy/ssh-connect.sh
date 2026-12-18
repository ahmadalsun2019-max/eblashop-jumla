# يُستدعى بـ source من إجراءات GitHub: يجهّز الدخول إلى الخادم.
# يدخل: IP، ومعه SSH_KEY (سر SERVER_SSH_KEY) أو SSHPASS (سر SERVER_PASSWORD) أو كلاهما.
# يخرج: PRE و SSHO للاستعمال هكذا:  $PRE $SSHO root@"$IP" "أمر"   و   $PRE rsync -e "$SSHO" ...
#        و USEKEY=1 حين يكون الدخول بالمفتاح فعلًا.
# إن وُجد المفتاح ولم يكن مركّبًا على الخادم بعد، يُركَّب بكلمة السر مرة واحدة ثم يُستعمل.
ebla_ssh_setup() {
  local base="-o StrictHostKeyChecking=accept-new -o ServerAliveInterval=20 -o ConnectTimeout=20 -p ${SSH_PORT:-22}"
  local kf="$HOME/.ssh/ebla"
  mkdir -p "$HOME/.ssh"; chmod 700 "$HOME/.ssh"
  USEKEY=0; PRE=""; SSHO=""
  if [ -n "${SSHPASS:-}" ] && ! command -v sshpass >/dev/null; then sudo apt-get install -y sshpass >/dev/null; fi
  if [ -n "${SSH_KEY:-}" ]; then
    printf '%s\n' "$SSH_KEY" | tr -d '\r' > "$kf"; chmod 600 "$kf"
    local t="ssh -i $kf -o IdentitiesOnly=yes -o BatchMode=yes $base"
    if $t root@"$IP" true 2>/dev/null; then
      USEKEY=1
    elif [ -n "${SSHPASS:-}" ] && ssh-keygen -y -f "$kf" > "$kf.pub" 2>/dev/null \
      && sshpass -e ssh -o PubkeyAuthentication=no $base root@"$IP" 'umask 077; mkdir -p /root/.ssh; k=$(cat); grep -qxF "$k" /root/.ssh/authorized_keys 2>/dev/null || echo "$k" >> /root/.ssh/authorized_keys' < "$kf.pub" \
      && $t root@"$IP" true; then
      USEKEY=1; echo "ssh key installed on the server"
    fi
  fi
  if [ "$USEKEY" = 1 ]; then
    SSHO="ssh -i $kf -o IdentitiesOnly=yes -o BatchMode=yes $base"
  elif [ -n "${SSHPASS:-}" ]; then
    if [ -n "${SSH_KEY:-}" ]; then echo "::warning::SERVER_SSH_KEY did not work, using SERVER_PASSWORD this time"; fi
    PRE="sshpass -e"; SSHO="ssh -o PubkeyAuthentication=no $base"
  else
    echo "::error::Cannot reach the server: add SERVER_PASSWORD, or a SERVER_SSH_KEY that is installed on the server"; return 1
  fi
}
