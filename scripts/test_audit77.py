import unittest
from audit77 import audit, features, information, np


class AuditTests(unittest.TestCase):
    def test_known_signals(self):
        x = np.array([[0, 1]*50, [0]*50+[9]*50, [0]*100])
        chi, lag, split, power = features(x)
        self.assertAlmostEqual(chi[2], 900)
        self.assertAlmostEqual(lag[0, 0], -.99)
        self.assertEqual(power[0].argmax()+2, 50)
        self.assertEqual(split[1].argmax()+2, 10)
        self.assertAlmostEqual(information(x, x)[0], np.log(2))
        self.assertAlmostEqual(information(x[:1], x[1:2])[0], 0)

    def test_holdout_does_not_change_discovery_statistics(self):
        draws = [dict(date=str(1000+i), first=str(123456+i)) for i in range(500)]
        first = audit(draws, 32)
        for d in draws[400:]:
            d["first"] = "000000"
        second = audit(draws, 32)
        for a, b in zip(first["discovery"]["rows"], second["discovery"]["rows"]):
            self.assertEqual((a["value"], a["p"]), (b["value"], b["p"]))
        self.assertNotEqual(first["check"], second["check"])


if __name__ == "__main__":
    unittest.main()
