"""Check motor vehicle eligibility without a PBF or a network connection."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'tools'))
from build_motor import mask

def check(expected, kind='residential', cls=6, **tags):
    assert mask(tags,cls,kind)==expected,(kind,tags,expected)

check(15)
check(3,oneway='yes')
check(12,oneway='-1')
check(1,'motorway',0)
check(5,'motorway_link',0)
check(3,junction='roundabout')
check(11,oneway='yes',**{'oneway:motorcycle':'no'})
check(10,motorcar='no')
check(5,motorcycle='no')
check(10,motor_vehicle='no',motorcycle='yes')
check(10,width='1.8')
check(0,access='private')
check(0,access='destination')
check(0,**{'access:conditional':'no @ (07:00-10:00)'})
check(5,**{'motorcycle:conditional':'no @ (07:00-10:00)'})
check(0,oneway='reversible')
check(14,**{'motorcar:forward':'no'})
check(0,area='yes')
print('Directional, motorway, access, width and conditional profiles passed')
