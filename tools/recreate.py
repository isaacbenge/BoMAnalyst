"""Regenerate every numeric result, offline. Run this file from any working directory."""
from pathlib import Path
import subprocess,sys
for command in ['texts','scan 120 90 150','whole','checks','sensitivity','period','publish']:
    script,*args=command.split()
    subprocess.run([sys.executable,'-X','utf8',str(Path(__file__).with_name(script+'.py')),*args],check=True)
