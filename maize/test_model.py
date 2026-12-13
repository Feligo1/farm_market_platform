import unittest
import pandas as pd
from collect import classify
from train import features,assess
class MaizeTests(unittest.TestCase):
    def test_titles(self):
        self.assertEqual(classify('Zambia lifts maize export ban'),['export_reopened'])
        self.assertEqual(classify('No maize export ban'),[])
        self.assertEqual(classify('FRA maize purchasing price'),['procurement'])
        self.assertEqual(classify('Power supply loss of 150 MW'),['power_loss'])
    def test_time(self):
        dates=pd.period_range('2024-01',periods=12,freq='M')
        s=pd.Series(range(1,13),index=dates)
        d=pd.DataFrame({'mw':s,'rain':s})
        ev=[('2024-07-05','procurement','FRA','')]
        _,x=features(s,d,ev)
        self.assertEqual(x.iloc[5].procurement,0)
        self.assertEqual(x.iloc[6].procurement,1)
        self.assertEqual(x.iloc[6].rain,.06)
        d.iloc[6:]=1000
        _,after=features(s,d,ev)
        pd.testing.assert_frame_equal(x.iloc[:7],after.iloc[:7])
        self.assertNotIn('forecast',assess(s,d,ev,dates[-1]+1))
if __name__=='__main__':unittest.main()
