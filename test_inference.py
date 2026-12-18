from datetime import datetime
from unittest import TestCase
from unittest.mock import patch
from live import IST, samples
from inference import FEATURES, attach


class ModelMap(TestCase):
    def test_split_geometry(self):
        path=dict(geometry=dict(coordinates=[[77,28],[77.1,28]]),
                  legs=[dict(annotation=dict(distance=[12000],duration=[600]))])
        lines=[]
        parts=list(samples(path, lines))
        self.assertEqual([x[0] for x in parts],[5,5,2])
        self.assertEqual(lines[0][-1],lines[1][0])
        self.assertEqual(lines[-1][-1],[28,77.1])

    def test_features_and_limits(self):
        data=dict(rows=[[500,None],[300,500]],durations=[10,10],
                  layers={k:[[n,n],[n,n]] for n,k in enumerate(FEATURES)})
        with patch("inference.classifier") as factory:
            factory.return_value.predict.return_value=[1]
            attach(data,datetime(2026,12,20,9,45,tzinfo=IST))
            factory.return_value.predict.assert_called_once_with([(500,0,1,2,3,4,5,9,-2)])
            self.assertEqual(data["layers"]["ml"],[[1,None],[None,None]])
            attach(data,datetime(2026,7,20,5,tzinfo=IST))
            self.assertEqual(data["layers"]["ml"],[[None,None],[None,None]])

    def test_regression_is_separate(self):
        from inference import estimate
        route={"layers":{k:[[None,None]] for k in ("lower","estimate","upper")},"rows":[[24140,100]]}
        with patch("inference.regressors") as factory:
            from unittest.mock import Mock
            models=[Mock() for _ in range(3)]
            for model,output in zip(models,[450,140,810]):
                model.predict.return_value=[output]
            factory.return_value=models
            estimate(route,{(1,2):[(0,0)]})
        self.assertEqual(route["layers"]["estimate"],[[450,None]])
        self.assertEqual(route["layers"]["lower"],[[140,None]])
        self.assertEqual(route["rows"],[[24140,100]])
