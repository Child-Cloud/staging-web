{ pkgs }: {
  deps = [
    pkgs.nodejs_20          # includes npm
    pkgs.bash               # for sh/bash build/run commands
    pkgs.wget               # used by your HEALTHCHECK
    pkgs.git
  ];
}
